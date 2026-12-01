import { describe, expect, it } from 'vitest';
import type { OrderLine } from '@pastalavista/shared';
import { CATEGORIES, PRODUCTS, catalog } from '../../test/catalogFixture';
import { buildCatalog } from '../domain/catalog/catalog';
import { EMPTY_DIETARY_FILTERS, type DietaryFilters } from '../shared/dietary';
import { INITIAL_OFFER_STATE, type OfferState } from '../shared/offer';
import { activeOfferId, offerStep, type OfferStepInput } from './offer';

const line = (productId: string, quantity = 1): OrderLine => ({
  id: productId,
  productId,
  quantity,
  extraXl: false,
  options: [],
});

const fullCart = [line('comp-classique', 2), line('drink-eau'), line('drink-jus')];

const step = (overrides: Partial<OfferStepInput> = {}) =>
  offerStep({
    offerId: 'duo',
    state: INITIAL_OFFER_STATE,
    visit: 'visit-1',
    singleSuggestion: false,
    suggestionUsed: false,
    catalog,
    cart: [line('comp-classique')],
    filters: EMPTY_DIETARY_FILTERS,
    ...overrides,
  });

const accepted: OfferState = { answer: 'accepted', seenVisit: 'visit-1' };

/** Catalogue dont les allergènes des boissons sont renseignés ; le jus contient du lait. */
const declared = buildCatalog(
  PRODUCTS.map((product) => ({
    ...product,
    allergenStatus: 'declared' as const,
    allergens:
      product.id === 'drink-jus' ? [{ code: 'milk' as const, presence: 'contains' as const }] : [],
  })),
  CATEGORIES,
);
const noMilk: DietaryFilters = { avoidedAllergens: ['milk'], diets: [] };

describe('offre duo : quand la montrer', () => {
  it('la propose seulement quand la règle la demande, à la place de la suggestion', () => {
    expect(step()).toEqual({ view: { status: 'proposed' }, replacesSuggestion: true });
    expect(step({ offerId: null })).toEqual({
      view: { status: 'hidden' },
      replacesSuggestion: false,
    });
  });

  it('refusée, elle disparaît et rien ne la remplace pendant ce passage', () => {
    const state: OfferState = { answer: 'declined', seenVisit: 'visit-1' };
    expect(step({ state })).toEqual({ view: { status: 'hidden' }, replacesSuggestion: true });
    expect(step({ state, visit: 'visit-2' })).toEqual({
      view: { status: 'hidden' },
      replacesSuggestion: false,
    });
  });

  it('ignorée, elle ne revient pas lors d’un nouveau passage au paiement', () => {
    const state: OfferState = { answer: 'none', seenVisit: 'visit-1' };
    expect(step({ state }).view.status).toBe('proposed');
    expect(step({ state, visit: 'visit-2' }).view.status).toBe('hidden');
  });

  it('en parcours pressé, elle est la seule suggestion de la commande', () => {
    expect(step({ singleSuggestion: true, suggestionUsed: true }).view.status).toBe('hidden');
    const ignored: OfferState = { answer: 'none', seenVisit: 'visit-1' };
    expect(step({ state: ignored, visit: 'visit-2', singleSuggestion: true })).toEqual({
      view: { status: 'hidden' },
      replacesSuggestion: true,
    });
  });
});

describe('offre duo : après accord', () => {
  it('indique ce qui manque, puis s’applique ; le retrait d’un article la suspend', () => {
    expect(step({ state: accepted }).view).toEqual({
      status: 'incomplete',
      missing: { main: 1, drink: 2 },
      hasExcludedLine: false,
    });
    expect(step({ state: accepted, cart: fullCart }).view.status).toBe('applied');
    expect(step({ state: accepted, cart: fullCart.slice(0, 2) }).view.status).toBe('incomplete');
  });

  it('reste acquise si la détection ne dit plus le client accompagné', () => {
    expect(step({ state: accepted, offerId: null, cart: fullCart }).view.status).toBe('applied');
  });

  it('seul un accord permet de transmettre l’offre à l’API', () => {
    const none = EMPTY_DIETARY_FILTERS;
    expect(activeOfferId(INITIAL_OFFER_STATE, catalog, fullCart, none)).toBeNull();
    expect(activeOfferId(accepted, catalog, fullCart, none)).toBe('duo');
    expect(activeOfferId(accepted, catalog, fullCart.slice(1), none)).toBeNull();
  });
});

describe('offre duo : filtres alimentaires', () => {
  it('un produit écarté par un filtre ne complète pas l’offre', () => {
    const input = { state: accepted, catalog: declared, cart: fullCart, filters: noMilk };
    expect(step(input).view).toEqual({
      status: 'incomplete',
      missing: { main: 0, drink: 1 },
      hasExcludedLine: true,
    });
    expect(activeOfferId(accepted, declared, fullCart, noMilk)).toBeNull();
    const twoWaters = [line('comp-classique', 2), line('drink-eau', 2)];
    expect(activeOfferId(accepted, declared, twoWaters, noMilk)).toBe('duo');
  });

  it('n’est pas proposée si les filtres écartent tout un emplacement', () => {
    // Catalogue d'origine : aucune boisson n'a d'allergènes renseignés
    expect(step({ filters: noMilk }).view.status).toBe('hidden');
    expect(step({ catalog: declared, filters: noMilk }).view.status).toBe('proposed');
  });
});
