import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { FastifyInstance } from 'fastify';
import type { OrderDraftDto, ProductDto } from '@pastalavista/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/http/app';
import { buildTestContext, USUAL_LINES, type TestContext } from './support';

interface ToolReply {
  isError?: boolean;
  structuredContent?: {
    products?: (ProductDto & { priceCents: number })[];
    draft?: OrderDraftDto;
    token?: string;
  };
  content: { type: string; text?: string }[];
}

describe('serveur MCP', () => {
  let ctx: TestContext;
  let app: FastifyInstance;
  let client: Client;
  let url: string;

  beforeEach(async () => {
    ctx = buildTestContext();
    app = await buildApp(ctx.container, { corsOrigins: [], logLevel: 'silent' });
    url = await app.listen({ host: '127.0.0.1', port: 0 });
    client = new Client({ name: 'test', version: '1.0.0' });
    await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', url)));
  });

  afterEach(async () => {
    await client.close();
    await app.close();
  });

  const call = async (name: string, args: Record<string, unknown>) =>
    (await client.callTool({ name, arguments: args })) as ToolReply;
  const order = { mode: 'takeaway', locale: 'fr', lines: USUAL_LINES };

  it('expose les quatre outils, sans paiement ni identifiant de client', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'create_order_draft',
      'get_order_draft',
      'list_products',
      'update_order_draft',
    ]);
    expect(JSON.stringify(tools)).not.toContain('customerId');
  });

  it('liste le menu dans la langue demandée, avec prix, kcal et allergènes', async () => {
    const reply = await call('list_products', { locale: 'en' });
    const products = reply.structuredContent?.products ?? [];
    const penne = products.find((p) => p.id === 'pasta-penne');
    expect(penne).toMatchObject({ allergenStatus: expect.any(String), priceCents: 850 });
    expect(penne?.kcal).toBeGreaterThan(0);
    const composition = products.find((p) => p.kind === 'composition');
    expect(composition?.priceCents).toBeGreaterThan(0);
    expect(composition?.kcal).toBeGreaterThan(0);
  });

  it('un brouillon créé par MCP se récupère à la borne avec son code PL-xxxx', async () => {
    const created = await call('create_order_draft', order);
    const draft = created.structuredContent?.draft;
    expect(draft?.code).toMatch(/^PL-\d{4}$/);
    expect(draft).not.toHaveProperty('customerId');

    const retrieved = await app.inject({
      method: 'POST',
      url: '/api/v1/order-drafts/retrieve',
      payload: { kioskId: 'kiosk-01', code: draft?.code },
    });
    expect(retrieved.statusCode).toBe(200);
    expect(retrieved.json().draft.id).toBe(draft?.id);
  });

  it('relit et modifie un brouillon avec son jeton', async () => {
    const created = (await call('create_order_draft', order)).structuredContent;
    const access = { id: created?.draft?.id, token: created?.token };
    const updated = await call('update_order_draft', { ...access, ...order, mode: 'dine-in' });
    expect(updated.structuredContent?.draft?.mode).toBe('dine-in');
    const read = await call('get_order_draft', access);
    expect(read.structuredContent?.draft?.mode).toBe('dine-in');
    const refused = await call('get_order_draft', { ...access, token: 'faux' });
    expect(refused.isError).toBe(true);
    expect(refused.content[0]?.text).toContain('INVALID_DRAFT_TOKEN');
  });

  it.each([
    ['un produit inconnu', { ...order, lines: [{ productId: 'pizza', quantity: 1 }] }],
    ['un identifiant de client', { ...order, customerId: 'cust-jeremy' }],
    ['une commande vide', { ...order, lines: [] }],
    ['une langue inconnue', { ...order, locale: 'de' }],
  ])('refuse %s par une erreur d’outil sans détail interne', async (_label, args) => {
    const reply = await call('create_order_draft', args);
    expect(reply.isError).toBe(true);
    expect(JSON.stringify(reply.content)).not.toMatch(/node_modules|\.ts:|\bat /);
  });

  it('une erreur imprévue ne révèle rien', async () => {
    ctx.container.catalog.listProducts = () => Promise.reject(new Error('secret interne'));
    const reply = await call('list_products', { locale: 'fr' });
    expect(reply.isError).toBe(true);
    expect(JSON.stringify(reply)).not.toContain('secret interne');
  });

  it.each([
    ['un hôte étranger', { host: 'exemple.com' }],
    ['une origine étrangère', { host: 'localhost', origin: 'http://exemple.com' }],
  ])('refuse %s', async (_label, headers) => {
    const response = await app.inject({ method: 'POST', url: '/mcp', headers, payload: {} });
    expect(response.statusCode).toBe(403);
  });

  it('laisse les routes REST inchangées', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(response.json().status).toBe('ok');
  });
});
