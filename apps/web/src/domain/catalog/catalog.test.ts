import { describe, expect, it } from 'vitest';
import { CATEGORIES, PRODUCTS } from '../../../test/catalogFixture';
import { buildCatalog, menuCategories } from './catalog';

describe('rubriques du menu (L30)', () => {
  it('garde l’ordre du catalogue et « Composer », masque une rubrique sans plat', () => {
    const catalog = buildCatalog(PRODUCTS, [
      ...CATEGORIES,
      { id: 'cat-desserts', name: 'Desserts', sortOrder: 3 },
    ]);
    expect(menuCategories(catalog).map((category) => category.id)).toEqual([
      'cat-composer',
      'cat-populaires',
      'cat-boissons',
    ]);
  });
});
