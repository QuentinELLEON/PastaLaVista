import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import {
  computeTotals,
  indexProducts,
  localeSchema,
  MAX_LINES_PER_ORDER,
  ORDER_MODES,
  orderLineInputSchema,
  type ProductDto,
} from '@pastalavista/shared';
import type { Container } from '../composition-root';
import type { OrderDraft } from '../domain/entities';
import { runTool } from './tool-result';

export const MCP_SERVER_INFO = { name: 'pastalavista', version: '1.0.0' };

// Listes strictes : un champ en trop (customerId, origine, borne...) fait refuser l'appel
const draftContent = {
  mode: z.enum(ORDER_MODES).describe('Sur place (dine-in) ou à emporter (takeaway)'),
  locale: localeSchema,
  lines: z.array(orderLineInputSchema).min(1).max(MAX_LINES_PER_ORDER),
};
const draftAccess = { id: z.string().min(1), token: z.string().min(1) };

/** Les produits du catalogue, avec la nutrition des compositions et formules calculée. */
function describeProducts(products: ProductDto[]): ProductDto[] {
  const index = indexProducts(products);
  return products.map((product) => {
    const { kcal, proteinG } = computeTotals(
      [{ productId: product.id, quantity: 1, extraXl: false, options: [] }],
      index,
    );
    return { ...product, kcal, proteinG };
  });
}

export type McpServices = Pick<Container, 'catalog' | 'drafts'>;

/** Outils MCP au-dessus des services du domaine. Le paiement n'est volontairement pas exposé. */
export function createMcpServer(
  container: McpServices,
  onUnexpected: (error: unknown) => void,
): McpServer {
  const server = new McpServer(MCP_SERVER_INFO);
  const run = (tool: () => Promise<Record<string, unknown>>) => runTool(tool, onUnexpected);

  /** Brouillon renvoyé à l'agent : jamais d'identifiant de client. */
  async function describeDraft(draft: OrderDraft) {
    const { customerId: _private, ...dto } = await container.drafts.toDto(draft);
    return dto;
  }

  server.registerTool(
    'list_products',
    {
      description:
        'Menu : prix en centimes, kcal, protéines, allergènes et leur statut. ' +
        '« unknown » signifie que la déclaration est incomplète, jamais que le produit est sûr.',
      inputSchema: z.strictObject({ locale: localeSchema }),
      annotations: { readOnlyHint: true },
    },
    ({ locale }) =>
      run(async () => ({
        products: describeProducts(await container.catalog.listProducts(locale)),
      })),
  );

  server.registerTool(
    'create_order_draft',
    {
      description:
        'Prépare une commande à terminer à la borne avec son code PL-xxxx. Aucun paiement. ' +
        'Conserver « id » et « token » pour la relire ou la modifier.',
      inputSchema: z.strictObject(draftContent),
    },
    (input) =>
      run(async () => {
        const draft = await container.drafts.create({
          ...input,
          origin: 'smartphone',
          customerId: null,
        });
        return { draft: await describeDraft(draft), token: draft.token };
      }),
  );

  server.registerTool(
    'get_order_draft',
    {
      description: 'Relit une commande préparée.',
      inputSchema: z.strictObject(draftAccess),
      annotations: { readOnlyHint: true },
    },
    ({ id, token }) =>
      run(async () => ({ draft: await describeDraft(await container.drafts.get(id, token)) })),
  );

  server.registerTool(
    'update_order_draft',
    {
      description: 'Remplace le contenu d’une commande préparée.',
      inputSchema: z.strictObject({ ...draftAccess, ...draftContent }),
    },
    ({ id, token, ...content }) =>
      run(async () => ({
        draft: await describeDraft(await container.drafts.update(id, token, content)),
      })),
  );

  return server;
}
