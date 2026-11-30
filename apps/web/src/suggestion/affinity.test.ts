import { describe, expect, it } from 'vitest';
import type { ProductDto } from '@pastalavista/shared';
import { catalog } from '../../test/catalogFixture';
import { buildCatalog } from '../domain/catalog/catalog';
import { EMPTY_DIETARY_FILTERS } from '../shared/dietary';
import { sortByProtein, suggestAffinityProduct } from './affinity';

describe('suggestion et comparaison des protéines', () => {
  it('classe les protéines sans modifier la liste d’origine et compare les portions XL', () => {
    const options = catalog.products.filter((product) => product.kind === 'pasta');
    expect(sortByProtein(options, catalog, true).map(({ id }) => id)).toEqual([
      'pasta-complete',
      'pasta-penne',
    ]);
    expect(options.map(({ id }) => id)).toEqual(['pasta-penne', 'pasta-complete']);
  });

  it('écarte les incompatibilités explicites avant de classer une affinité', () => {
    const base = catalog.byId.get('drink-eau')!;
    const drinks: ProductDto[] = [
      { ...base, id: 'seen', allergenStatus: 'declared' },
      {
        ...base,
        id: 'high',
        proteinG: 30,
        allergenStatus: 'declared',
        allergens: [{ code: 'milk', presence: 'contains' }],
      },
      { ...base, id: 'ok', proteinG: 8, allergenStatus: 'declared' },
    ];
    const local = buildCatalog(drinks, catalog.categories);
    const affinity = {
      targetId: 'seen',
      categoryId: base.categoryId,
      tendency: null,
      protein: true,
    };
    expect(suggestAffinityProduct(affinity, local, [], EMPTY_DIETARY_FILTERS)?.id).toBe('high');
    expect(
      suggestAffinityProduct(affinity, local, [], { avoidedAllergens: ['milk'], diets: [] })?.id,
    ).toBe('ok');
    expect(local.products).toEqual(drinks);
  });
});
