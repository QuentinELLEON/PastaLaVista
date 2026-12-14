import { randomUUID } from 'node:crypto';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { FastifyInstance } from 'fastify';
import {
  chatSettingsSchema,
  type ChatReplyDto,
  type KitchenTicketDto,
  type OrderDraftDto,
} from '@pastalavista/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContainer } from '../src/composition-root';
import { buildApp } from '../src/http/app';
import { LOGIN_TTL_SECONDS, TTL_MINUTES } from './support';

/*
 * Scénario de démonstration de bout en bout, sur un vrai port local : conversation et réglages
 * d'écran, commande par un agent MCP, récupération et paiement à la borne, puis le même assistant
 * par ACP. Les étapes rejouables à la main sont décrites dans docs/api.md.
 */

const KIOSK = 'kiosk-01';

describe('scénario de démonstration MCP et ACP', () => {
  let app: FastifyInstance;
  let url: string;
  let mcp: Client;

  beforeAll(async () => {
    // Identifiants réels, comme en démonstration
    const container = createContainer({
      policy: {
        ttlMinutes: TTL_MINUTES,
        loginSessionTtlSeconds: LOGIN_TTL_SECONDS,
        mockAuthEnabled: true,
      },
    });
    app = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
    url = await app.listen({ host: '127.0.0.1', port: 0 });
    mcp = new Client({ name: 'agent-de-demonstration', version: '1.0.0' });
    await mcp.connect(new StreamableHTTPClientTransport(new URL('/mcp', url)));
  });

  afterAll(async () => {
    await mcp.close();
    await app.close();
  });

  async function http<T>(path: string, body?: object, headers: Record<string, string> = {}) {
    const response = await fetch(new URL(path, url), {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'content-type': 'application/json', ...headers } : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    expect(response.ok).toBe(true);
    return (await response.json()) as T;
  }

  const chat = (message: string, conversationId?: string) =>
    http<ChatReplyDto>('/api/v1/chat', { message, locale: 'fr', conversationId });
  const tool = async <T>(name: string, args: Record<string, unknown>) =>
    (await mcp.callTool({ name, arguments: args })).structuredContent as T;
  const retrieve = (code: string | undefined) =>
    http<{ draft: OrderDraftDto; token: string }>('/api/v1/order-drafts/retrieve', {
      kioskId: KIOSK,
      code,
    });
  const tickets = async () =>
    (await http<{ tickets: KitchenTicketDto[] }>('/api/v1/kitchen/tickets')).tickets;

  it('1. la conversation propose des réglages de la liste fermée, puis un plat', async () => {
    const adjusted = await chat('Écrivez plus gros et plus de contraste, s’il vous plaît');
    expect(chatSettingsSchema.parse(adjusted.settings)).toEqual({
      settings: { textScale: 'large', highContrast: true },
      origin: 'explicit',
    });
    expect((await chat('Changez la police d’écriture')).settings).toBeUndefined();

    const proposed = await chat('Beaucoup de protéines');
    const added = await chat('Ajoute la première', proposed.conversationId);
    expect(added.suggestions).toEqual([proposed.suggestions[0]]);
    expect(added.draft).toBeUndefined();
  });

  it('2. un agent MCP commande, la borne récupère et encaisse, la cuisine reçoit', async () => {
    const [plate] = (await chat('Beaucoup de protéines')).suggestions;
    const lines = plate?.lines ?? [];
    const created = await tool<{ draft: OrderDraftDto; token: string }>('create_order_draft', {
      mode: 'dine-in',
      locale: 'fr',
      lines,
    });
    expect(created.draft).not.toHaveProperty('customerId');
    const water = { productId: 'drink-eau', quantity: 1, extraXl: false, options: [] };
    await tool('update_order_draft', {
      id: created.draft.id,
      token: created.token,
      mode: 'dine-in',
      locale: 'fr',
      lines: [...lines, water],
    });
    expect(await tickets()).toEqual([]);

    const atKiosk = await retrieve(created.draft.code);
    expect(atKiosk.draft.lines).toHaveLength(2);
    // Aucun compte n'est rattaché à une commande passée par un agent
    expect(atKiosk.draft.customerId).toBeNull();
    await http(
      `/api/v1/order-drafts/${atKiosk.draft.id}/pay`,
      { kioskId: KIOSK, method: 'card' },
      { 'x-draft-token': atKiosk.token },
    );
    expect(await tickets()).toHaveLength(1);
  });

  it('3. le même assistant prépare une commande par ACP', async () => {
    const sessionId = randomUUID();
    const say = async (content: string) => {
      const run = await http<{ output: { parts: { content: string }[] }[] }>('/acp/runs', {
        agent_name: 'pastalavista-assistant',
        session_id: sessionId,
        input: [{ role: 'user', parts: [{ content_type: 'text/plain', content }] }],
      });
      const data = run.output[0]?.parts[1]?.content;
      return data ? (JSON.parse(data) as Pick<ChatReplyDto, 'draft'>) : {};
    };
    await say('Beaucoup de protéines');
    await say('Ajoute la première');
    const { draft } = await say('Ajoute une eau');
    const atKiosk = await retrieve(draft?.code);
    expect(atKiosk.draft.lines).toMatchObject(draft?.lines ?? []);
    expect(await tickets()).toHaveLength(1);
  });
});
