import { describe, expect, it } from 'vitest';
import { PRODUCT_SEED } from '../../api/src/infrastructure/seed/catalog.seed';
import { photoUrl } from '../src/ui/shared/ProductPhoto';

describe('photos des produits', () => {
  it('chaque produit du catalogue de l’API a sa photo', () => {
    const missing = PRODUCT_SEED.filter((product) => !photoUrl(product.id)).map(
      (product) => product.id,
    );
    expect(missing).toEqual([]);
  });
});
