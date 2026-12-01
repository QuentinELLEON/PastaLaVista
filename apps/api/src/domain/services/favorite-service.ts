import {
  computeTotals,
  favoriteDishKey,
  UnknownProductError,
  type FavoriteDishDto,
  type SetFavoriteRequest,
} from '@pastalavista/shared';
import { DomainError } from '../errors';
import type { FavoriteRepository } from '../ports/repositories';
import type { IdGenerator } from '../ports/system';
import type { CatalogService } from './catalog-service';

export class FavoriteService {
  constructor(
    private readonly favorites: FavoriteRepository,
    private readonly catalog: CatalogService,
    private readonly ids: IdGenerator,
  ) {}

  list(customerId: string): Promise<FavoriteDishDto[]> {
    return this.favorites.list(customerId);
  }

  async set(
    customerId: string,
    { line, selected }: SetFavoriteRequest,
  ): Promise<FavoriteDishDto[]> {
    const key = favoriteDishKey(line);
    if (selected) {
      try {
        computeTotals([line], await this.catalog.pricingIndex());
      } catch (error) {
        if (error instanceof UnknownProductError) {
          throw new DomainError('UNKNOWN_PRODUCT', error.message, { productId: error.productId });
        }
        throw error;
      }
      await this.favorites.add(customerId, key, {
        id: this.ids.newId(),
        line: { ...line, quantity: 1 },
      });
    } else {
      await this.favorites.remove(customerId, key);
    }
    return this.list(customerId);
  }
}
