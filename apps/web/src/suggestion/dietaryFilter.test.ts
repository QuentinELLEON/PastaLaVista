import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../domain/catalog/catalog';
import { PRODUCTS, CATEGORIES } from '../../test/catalogFixture';
import { SUGGESTION_POLICY } from '../adaptation/rules/suggestions.data';
import { dietarySuggestionFilter } from './dietaryFilter';
import { suggestionEngine } from './engine';

describe('filtre obligatoire des suggestions du panier', () => {
  it('écarte les traces, le manque de données et les compléments incompatibles', () => {
    const catalog = buildCatalog(
      PRODUCTS.map((product) => {
        if (product.id === 'drink-eau')
          return { ...product, allergenStatus: 'declared', dietTags: [{ code: 'vegetarian' }] };
        if (product.id === 'drink-jus')
          return {
            ...product,
            allergenStatus: 'declared',
            dietTags: [{ code: 'vegetarian' }],
            allergens: [{ code: 'milk', presence: 'may-contain' }],
          };
        return product;
      }),
      CATEGORIES,
    );
    const cart = [{ id: 'a', productId: 'pasta-penne', quantity: 1, extraXl: false, options: [] }];
    for (const mode of ['generic', 'single', 'need-based'] as const) {
      const offers = suggestionEngine.suggest({
        placement: 'checkout',
        policy: SUGGESTION_POLICY,
        mode,
        catalog,
        cart,
        mandatoryFilters: [
          dietarySuggestionFilter(catalog, cart, {
            avoidedAllergens: ['milk'],
            diets: ['vegetarian'],
          }),
        ],
      });
      expect(offers.flatMap(({ products }) => products.map(({ id }) => id))).toEqual(['drink-eau']);
    }
  });
});
