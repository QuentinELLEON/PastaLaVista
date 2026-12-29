import type { Locale, ProductDto } from '@pastalavista/shared';

/**
 * Le menu tel que l'assistant le lit, à la demande. L'implémentation passe par un outil MCP ;
 * remplaçable en test.
 */
export interface MenuSource {
  listProducts(locale: Locale): Promise<ProductDto[]>;
}
