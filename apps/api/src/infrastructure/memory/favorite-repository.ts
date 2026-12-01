import type { FavoriteDishDto } from '@pastalavista/shared';
import type { FavoriteRepository } from '../../domain/ports/repositories';

export class MemoryFavoriteRepository implements FavoriteRepository {
  private readonly customers = new Map<string, Map<string, FavoriteDishDto>>();

  async list(customerId: string): Promise<FavoriteDishDto[]> {
    return structuredClone([...(this.customers.get(customerId)?.values() ?? [])]);
  }

  async add(customerId: string, key: string, favorite: FavoriteDishDto): Promise<void> {
    const current = this.customers.get(customerId) ?? new Map<string, FavoriteDishDto>();
    if (!current.has(key)) current.set(key, structuredClone(favorite));
    this.customers.set(customerId, current);
  }

  async remove(customerId: string, key: string): Promise<void> {
    this.customers.get(customerId)?.delete(key);
  }
}
