import { describe, expect, it } from 'vitest';
import type { OrderLine } from '@pastalavista/shared';
import { catalog } from '../../test/catalogFixture';
import { createSuggestionEngine, suggestionEngine } from './engine';
import type { Suggestion } from './types';

const plate: OrderLine = {
  id: 'plate',
  productId: 'pasta-penne',
  quantity: 1,
  extraXl: false,
  options: [{ productId: 'sauce-tomate', quantity: 1 }],
};
const water: OrderLine = { ...plate, id: 'water', productId: 'drink-eau', options: [] };
const productIds = (offers: Suggestion[]) =>
  offers.flatMap((offer) => offer.products.map((product) => product.id));

describe('suggestions au paiement (RU2 / RU7)', () => {
  it('garde toutes les boissons dans le même bloc en mode générique', () => {
    const offers = suggestionEngine.suggest({ mode: 'generic', catalog, cart: [plate] });
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ kind: 'drink', reason: 'complementary-drink' });
    expect(productIds(offers)).toEqual(['drink-eau', 'drink-jus']);
  });

  it('propose une seule boisson qui ne figure pas déjà dans le panier en mode habitué', () => {
    const offers = suggestionEngine.suggest({ mode: 'single', catalog, cart: [plate, water] });
    expect(productIds(offers)).toEqual(['drink-jus']);
  });

  it('propose une protéine selon la priorité historique sur la dernière assiette', () => {
    const last = {
      ...plate,
      id: 'last',
      options: [...plate.options, { productId: 'top-oeuf', quantity: 1 }],
    };
    const offers = suggestionEngine.suggest({
      mode: 'need-based',
      catalog,
      cart: [plate, last, water],
    });
    expect(offers[0]).toMatchObject({
      kind: 'protein',
      reason: 'additional-protein',
      targetLineId: 'last',
    });
    expect(productIds(offers)).toEqual(['top-thon']);
  });

  it('revient à une boisson quand aucun supplément ne convient', () => {
    expect(productIds(suggestionEngine.suggest({ mode: 'need-based', catalog, cart: [] }))).toEqual(
      ['drink-eau'],
    );
    const offers = suggestionEngine.suggest({
      mode: 'need-based',
      catalog,
      cart: [plate],
      mandatoryFilters: [(candidate) => candidate.kind === 'drink'],
    });
    expect(productIds(offers)).toEqual(['drink-eau']);
  });

  it('applique les filtres obligatoires puis ceux du panier avant tout classement', () => {
    const filterCalls: string[] = [];
    const engine = createSuggestionEngine((eligible) => {
      expect(filterCalls).toEqual(['top-oeuf', 'top-thon', 'top-poulet', 'drink-eau', 'drink-jus']);
      expect(eligible.map((candidate) => candidate.productId)).toEqual([
        'top-thon',
        'top-poulet',
        'drink-jus',
      ]);
      return ['top-oeuf', 'drink-eau', 'top-poulet', 'top-thon'];
    });
    const offers = engine.suggest({
      mode: 'need-based',
      catalog,
      cart: [plate, water],
      mandatoryFilters: [
        ({ productId }) => {
          filterCalls.push(productId);
          return productId !== 'top-oeuf';
        },
      ],
    });
    expect(productIds(offers)).toEqual(['top-poulet']);
  });

  it('respecte le refus dans la session et une étape déjà close', () => {
    const base = { mode: 'need-based' as const, catalog, cart: [plate] };
    expect(suggestionEngine.suggest({ ...base, stepClosed: true })).toEqual([]);
    const later = suggestionEngine.suggest({ ...base, declinedOffers: new Set(['protein']) });
    expect(productIds(later)).toEqual(['drink-eau']);
    expect(
      suggestionEngine.suggest({ ...base, declinedOffers: new Set(['drink', 'protein']) }),
    ).toEqual([]);
  });
});
