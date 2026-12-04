import { describe, expect, it } from 'vitest';
import type { ProductDto } from '@pastalavista/shared';
import { catalog } from '../../test/catalogFixture';
import { buildCatalog } from '../domain/catalog/catalog';
import { SUGGESTION_POLICY } from '../adaptation/rules/suggestions.data';
import { EMPTY_DIETARY_FILTERS, type DietaryFilters } from '../shared/dietary';
import { sortByProtein } from './affinity';
import { dietarySuggestionFilter } from './dietaryFilter';
import { suggestionEngine } from './engine';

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
    // L'affinité passe par le moteur unique : onglet « Pour vous », filtres obligatoires d'abord
    const suggestFor = (filters: DietaryFilters) =>
      suggestionEngine
        .suggest({
          placement: 'for-you',
          policy: SUGGESTION_POLICY,
          mode: 'generic',
          catalog: local,
          cart: [],
          affinity,
          mandatoryFilters: [dietarySuggestionFilter(local, [], filters)],
        })
        .find(({ reason }) => reason === 'affinity')?.products[0]?.id;
    expect(suggestFor(EMPTY_DIETARY_FILTERS)).toBe('high');
    expect(suggestFor({ avoidedAllergens: ['milk'], diets: [] })).toBe('ok');
    expect(local.products).toEqual(drinks);
  });
});
