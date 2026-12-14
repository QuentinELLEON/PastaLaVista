import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, type McpServer } from '@modelcontextprotocol/server';
import type { Locale, ProductDto } from '@pastalavista/shared';
import type { MenuSource } from '../../domain/ports/menu-source';

/** Client MCP interne : appelle « list_products » sur un serveur du même processus, sans réseau. */
export class McpMenuSource implements MenuSource {
  private client?: Promise<Client>;

  constructor(private readonly createServer: () => McpServer) {}

  async listProducts(locale: Locale): Promise<ProductDto[]> {
    const client = await this.connect();
    const result = await client.callTool({ name: 'list_products', arguments: { locale } });
    const products = (result.structuredContent as { products?: unknown } | undefined)?.products;
    if (result.isError || !Array.isArray(products)) {
      throw new Error('L’outil MCP « list_products » a échoué.');
    }
    return products as ProductDto[];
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
