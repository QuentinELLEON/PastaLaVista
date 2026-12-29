import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { beforeEach, describe, expect, it } from 'vitest';
import { createContainer, type Container } from '../src/composition-root';
import { buildApp } from '../src/http/app';
import { preferredLocale } from '../src/http/routes/acp-routes';
import { acpError, agentManifest, agentsList, run } from './acp-spec';
import { LOGIN_TTL_SECONDS, TTL_MINUTES } from './support';

const AGENT = 'pastalavista-assistant';

describe('API ACP', () => {
  let container: Container;
  let app: FastifyInstance;

  beforeEach(async () => {
    // Identifiants réels : la spécification exige des UUID
    container = createContainer({
      policy: {
        ttlMinutes: TTL_MINUTES,
        loginSessionTtlSeconds: LOGIN_TTL_SECONDS,
        mockAuthEnabled: true,
      },
    });
    app = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
  });

  const userMessage = (content: string) => [
    { role: 'user', parts: [{ content_type: 'text/plain', content }] },
  ];
  const post = (body: object, headers: Record<string, string> = {}) =>
    app.inject({ method: 'POST', url: '/acp/runs', payload: body, headers });
  const say = async (content: string, extra: object = {}, headers?: Record<string, string>) => {
    const response = await post(
      { agent_name: AGENT, input: userMessage(content), ...extra },
      headers,
    );
    expect(response.statusCode).toBe(200);
    const result = run.parse(response.json());
    const [text, data] = result.output[0]?.parts ?? [];
    return {
      sessionId: result.session_id,
      text: text?.content ?? '',
      data: data ? JSON.parse(data.content) : undefined,
    };
  };

  it('découvre l’agent et son manifeste', async () => {
    const list = await app.inject({ url: '/acp/agents' });
    expect(agentsList.parse(list.json()).agents.map((a) => a.name)).toEqual([AGENT]);
    const next = await app.inject({ url: '/acp/agents?offset=1' });
    expect(agentsList.parse(next.json()).agents).toEqual([]);
    const manifest = await app.inject({ url: `/acp/agents/${AGENT}` });
    expect(agentManifest.parse(manifest.json()).name).toBe(AGENT);
  });

  it.each([
    ['un agent inconnu', '/acp/agents/autre', 404, 'not_found'],
    ['une route inconnue', '/acp/rien', 404, 'not_found'],
    ['une pagination hors bornes', '/acp/agents?limit=0', 400, 'invalid_input'],
  ])('répond au format d’erreur d’ACP pour %s', async (_label, url, status, code) => {
    const response = await app.inject({ url });
    expect(response.statusCode).toBe(status);
    expect(acpError.parse(response.json()).code).toBe(code);
  });

  it('répond par un texte, et ajoute les propositions en JSON', async () => {
    const greeting = await say('Bonjour');
    expect(greeting.text).toContain('Bonjour');
    expect(greeting.data).toBeUndefined();
    const proposed = await say('Beaucoup de protéines');
    expect(proposed.data.suggestions.length).toBeGreaterThan(0);
    const settings = await say('Plus de contraste');
    expect(settings.data.settings.settings).toEqual({ highContrast: true });
  });

  it('suit la conversation d’une session, sans la mêler à une autre', async () => {
    const sessionId = randomUUID();
    await say('Beaucoup de protéines', { session_id: sessionId });
    const added = await say('Ajoute la première', { session_id: sessionId });
    expect(added.sessionId).toBe(sessionId);
    expect(added.data.draft.code).toMatch(/^PL-\d{4}$/);
    const other = await say('Ajoute la première', { session_id: randomUUID() });
    expect(other.data).toBeUndefined();

    const retrieved = await container.drafts.retrieve({
      kioskId: 'kiosk-01',
      code: added.data.draft.code,
    });
    expect(retrieved.lines).toHaveLength(1);
  });

  it('reprend la session créée par le serveur', async () => {
    const first = await say('Beaucoup de protéines');
    const second = await say('Ajoute la première', { session_id: first.sessionId });
    expect(second.data.draft).toBeDefined();
  });

  it('répond dans la langue de l’en-tête', async () => {
    const reply = await say('Привет', {}, { 'accept-language': 'ru-RU,ru;q=0.9' });
    expect(reply.text).toContain('Здравствуйте');
    expect(preferredLocale('de, en;q=0.5, ru;q=0.8')).toBe('ru');
    expect(preferredLocale('de')).toBe('fr');
    expect(preferredLocale(undefined)).toBe('fr');
  });

  it.each([
    ['le mode asynchrone', { mode: 'async' }, 400, 'async'],
    ['le mode en flux', { mode: 'stream' }, 400, 'stream'],
    ['une session distribuée', { session: { id: randomUUID(), history: [] } }, 400, 'session_id'],
    ['un agent inconnu', { agent_name: 'autre' }, 404, 'Agent inconnu'],
    ['un identifiant de session non UUID', { session_id: 'abc' }, 400, 'Données invalides'],
    ['une entrée vide', { input: [] }, 400, 'Données invalides'],
    ['un message trop long', { input: userMessage('a'.repeat(501)) }, 400, '500'],
    [
      'une image',
      { input: [{ role: 'user', parts: [{ content_type: 'image/png', content: 'x' }] }] },
      400,
      'text/plain',
    ],
    [
      'aucun message du client',
      { input: [{ ...userMessage('a')[0], role: 'agent' }] },
      400,
      'user',
    ],
  ])('refuse %s explicitement', async (_label, change, status, message) => {
    const response = await post({ agent_name: AGENT, input: userMessage('Bonjour'), ...change });
    expect(response.statusCode).toBe(status);
    expect(acpError.parse(response.json()).message).toContain(message);
  });

  it('refuse un JSON mal formé, et ne révèle rien d’une panne', async () => {
    const malformed = await app.inject({
      method: 'POST',
      url: '/acp/runs',
      headers: { 'content-type': 'application/json' },
      payload: '{',
    });
    expect(malformed.statusCode).toBe(400);
    expect(acpError.parse(malformed.json()).code).toBe('invalid_input');

    container.acp.run = () => Promise.reject(new Error('secret interne'));
    const failed = await post({ agent_name: AGENT, input: userMessage('Bonjour') });
    expect(failed.statusCode).toBe(500);
    expect(acpError.parse(failed.json()).code).toBe('server_error');
    expect(failed.body).not.toContain('secret');
  });
});
