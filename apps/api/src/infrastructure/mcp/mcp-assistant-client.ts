import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, type McpServer } from '@modelcontextprotocol/server';
import type { Locale, ProductDto } from '@pastalavista/shared';
import {
  ToolRefusedError,
  type AssistantDraft,
  type DraftContent,
  type DraftTools,
} from '../../domain/ports/draft-tools';
import type { MenuSource } from '../../domain/ports/menu-source';

/** Client MCP interne : appelle les outils d'un serveur du même processus, sans réseau. */
export class McpAssistantClient implements MenuSource, DraftTools {
  private client?: Promise<Client>;

  constructor(private readonly createServer: () => McpServer) {}

  async listProducts(locale: Locale): Promise<ProductDto[]> {
    const { products } = await this.call<{ products: ProductDto[] }>('list_products', { locale });
    return products;
  }

  createDraft(content: DraftContent): Promise<{ draft: AssistantDraft; token: string }> {
    return this.call('create_order_draft', { ...content });
  }

  async getDraft(id: string, token: string): Promise<AssistantDraft> {
    return (await this.call<{ draft: AssistantDraft }>('get_order_draft', { id, token })).draft;
  }

  async updateDraft(id: string, token: string, content: DraftContent): Promise<AssistantDraft> {
    const args = { id, token, ...content };
    return (await this.call<{ draft: AssistantDraft }>('update_order_draft', args)).draft;
  }

  private async call<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const client = await this.connect();
    const result = await client.callTool({ name, arguments: args });
    if (result.isError) throw new ToolRefusedError(name, errorCode(result.content) ?? 'UNKNOWN');
    if (!result.structuredContent) throw new Error(`L’outil MCP « ${name} » n’a rien renvoyé.`);
    return result.structuredContent as T;
  }

  /** Une seule connexion, ouverte au premier besoin ; un échec n'est pas mis en cache. */
  private connect(): Promise<Client> {
    this.client ??= this.open().catch((error: unknown) => {
      this.client = undefined;
      throw error;
    });
    return this.client;
  }

  private async open(): Promise<Client> {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await this.createServer().connect(serverSide);
    const client = new Client({ name: 'pastalavista-assistant', version: '1.0.0' });
    await client.connect(clientSide);
    return client;
  }
}

/** Code de l'erreur métier écrit par le serveur dans le texte de la réponse. */
function errorCode(content: unknown): string | undefined {
  const [first] = content as { text?: string }[];
  try {
    return (JSON.parse(first?.text ?? '') as { error?: { code?: string } }).error?.code;
  } catch {
    return undefined;
  }
}
