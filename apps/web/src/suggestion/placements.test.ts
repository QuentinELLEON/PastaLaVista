import { describe, expect, it } from 'vitest';
import type { OrderLine, ProductDto } from '@pastalavista/shared';
import { CATEGORIES, PRODUCTS } from '../../test/catalogFixture';
import { SUGGESTION_POLICY } from '../adaptation/rules/suggestions.data';
import { buildCatalog } from '../domain/catalog/catalog';
import { EMPTY_DIETARY_FILTERS, type DietaryFilters } from '../shared/dietary';
import { dietarySuggestionFilter } from './dietaryFilter';
import { suggestionEngine } from './engine';
import { engineForProteinMode } from './protein';
import type { Suggestion, SuggestionInput, SuggestionPlacement } from './types';

const base = PRODUCTS[0]!;
const product = (id: string, kind: ProductDto['kind'], extra: Partial<ProductDto> = {}) => ({
  ...base,
  id,
  kind,
  name: id,
  allergenStatus: 'declared' as const,
  ...extra,
});

// Le mini-catalogue commun, complété de desserts, de formules et d'autres compositions populaires
const catalog = buildCatalog(
  [
    ...PRODUCTS,
    product('comp-veggie', 'composition', { categoryId: 'cat-populaires' }),
    product('comp-proteinee', 'composition', { categoryId: 'cat-populaires' }),
    product('comp-quatre', 'composition', { categoryId: 'cat-populaires' }),
    product('dessert-tiramisu', 'dessert', {
      categoryId: 'cat-desserts',
      allergens: [{ code: 'milk', presence: 'contains' }],
    }),
    product('dessert-fruits', 'dessert', { categoryId: 'cat-desserts' }),
    product('menu-classique', 'formula', {
      categoryId: 'cat-menus',
      compositionItems: [
        { productId: 'comp-classique', quantity: 1 },
        { productId: 'drink-eau', quantity: 1 },
        { productId: 'dessert-fruits', quantity: 1 },
      ],
    }),
  ],
  [
    ...CATEGORIES,
    { id: 'cat-desserts', name: 'Desserts', sortOrder: 3 },
    { id: 'cat-menus', name: 'Menus', sortOrder: 4 },
  ],
);

const line = (id: string, productId: string): OrderLine => ({
  id,
  productId,
  quantity: 1,
  extraXl: false,
  options: [],
});

function suggest(
  placement: SuggestionPlacement,
  cart: OrderLine[],
  extra: Partial<SuggestionInput> & { filters?: DietaryFilters } = {},
): Suggestion[] {
  const { filters = EMPTY_DIETARY_FILTERS, ...input } = extra;
  return suggestionEngine.suggest({
    placement,
    policy: SUGGESTION_POLICY,
    mode: 'generic',
    catalog,
    cart,
    mandatoryFilters: [dietarySuggestionFilter(catalog, cart, filters)],
    ...input,
  });
}
const ids = (suggestions: Suggestion[]) =>
  suggestions.flatMap(({ products }) => products.map(({ id }) => id));

describe('onglet « Pour vous » (L34)', () => {
  it('IHM standard : trois populaires et une découverte, chacune avec sa raison et sa règle', () => {
    const tiles = suggest('for-you', []);
    expect(ids(tiles)).toEqual([
      'comp-classique',
      'comp-veggie',
      'comp-proteinee',
      'dessert-tiramisu',
    ]);
    expect(tiles.map(({ ruleId }) => ruleId)).toEqual([
      'SG-for-you-popular',
      'SG-for-you-popular',
      'SG-for-you-popular',
      'SG-for-you-discovery',
    ]);
  });

  it('n’est jamais vide, même quand le panier contient déjà les populaires', () => {
    const cart = ['comp-classique', 'comp-veggie', 'comp-proteinee', 'comp-quatre'].map((id) =>
      line(id, id),
    );
    expect(ids(suggest('for-you', cart))).toEqual(['dessert-tiramisu']);
  });

  it('met l’affinité observée en tête, sans doublon ni dépassement du plafond', () => {
    const tiles = suggest('for-you', [], {
      affinity: {
        targetId: 'comp-classique',
        categoryId: 'cat-populaires',
        tendency: null,
        protein: false,
      },
    });
    expect(tiles[0]).toMatchObject({ reason: 'affinity', ruleId: 'SG-for-you-affinity' });
    expect(ids(tiles)).toHaveLength(SUGGESTION_POLICY.limits['for-you']);
    expect(new Set(ids(tiles)).size).toBe(ids(tiles).length);
  });
});

describe('après l’ajout d’un plat (L34)', () => {
  it('propose une boisson, puis un dessert une fois la boisson prise', () => {
    const dish = line('dish', 'comp-classique');
    const [drink] = suggest('after-add', [dish], { targetLineId: 'dish' });
    expect(drink).toMatchObject({ kind: 'drink', ruleId: 'SG-after-add-drink' });
    const [dessert] = suggest('after-add', [dish, line('water', 'drink-eau')], {
      targetLineId: 'dish',
    });
    expect(dessert).toMatchObject({ kind: 'dessert', ruleId: 'SG-after-add-dessert' });
  });

  it('ne propose rien après une formule, qui contient déjà boisson et dessert', () => {
    expect(
      suggest('after-add', [line('menu', 'menu-classique')], { targetLineId: 'menu' }),
    ).toEqual([]);
  });

  it('vise le plat ajouté pour la garniture protéinée', () => {
    const cart = [line('first', 'pasta-penne'), line('added', 'comp-classique')];
    const [protein] = suggest('after-add', cart, { mode: 'need-based', targetLineId: 'first' });
    expect(protein).toMatchObject({ kind: 'topping', targetLineId: 'first' });
  });

  it('un refus dans la session ne revient pas, ni ici ni avant de payer', () => {
    const dish = line('dish', 'comp-classique');
    const declined = new Set(['drink'] as const);
    expect(suggest('after-add', [dish], { declined })[0]?.kind).toBe('dessert');
    expect(suggest('checkout', [dish], { declined })[0]?.kind).toBe('dessert');
    // L'onglet reste une rubrique : il ne se vide pas pour autant
    expect(suggest('for-you', [], { declined: new Set(['product']) })).not.toEqual([]);
  });
});

describe('avant de payer (L34)', () => {
  it('l’offre duo passe avant toute autre suggestion et la remplace', () => {
    const cart = [line('a', 'comp-classique'), line('b', 'comp-veggie')];
    const offers = suggest('checkout', cart, { groupOffer: 'duo', strategies: new Set(['group']) });
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ kind: 'offer', offerId: 'duo', ruleId: 'SG-checkout-group' });
  });

  it('respecte le nombre maximal de cartes', () => {
    const many = buildCatalog(
      [...catalog.products, ...['a', 'b', 'c'].map((id) => product(`drink-${id}`, 'drink'))],
      catalog.categories,
    );
    const offers = suggestionEngine.suggest({
      placement: 'checkout',
      policy: SUGGESTION_POLICY,
      mode: 'generic',
      catalog: many,
      cart: [line('dish', 'comp-classique')],
    });
    expect(ids(offers)).toHaveLength(SUGGESTION_POLICY.limits.checkout);
  });
});

describe('mode protéines', () => {
  it('le classeur interchangeable met la garniture la plus riche en tête', () => {
    const [protein] = engineForProteinMode(true, catalog).suggest({
      placement: 'checkout',
      policy: SUGGESTION_POLICY,
      mode: 'need-based',
      catalog,
      cart: [line('plate', 'pasta-penne')],
    });
    expect(ids(protein ? [protein] : [])).toEqual(['top-poulet']);
  });
});

describe('filtre alimentaire obligatoire (D9)', () => {
  it('un produit exclu n’est suggéré à aucun emplacement', () => {
    const filters: DietaryFilters = { avoidedAllergens: ['milk'], diets: [] };
    const cart = [line('dish', 'comp-classique'), line('water', 'drink-eau')];
    const shown = [
      ...suggest('for-you', [], { filters }),
      ...suggest('for-you', [line('m', 'menu-classique')], { filters }),
      ...suggest('after-add', cart, { filters, targetLineId: 'dish' }),
      ...suggest('checkout', cart, { filters }),
    ];
    expect(ids(shown)).not.toContain('dessert-tiramisu');
    expect(ids(suggest('checkout', cart))).toContain('dessert-tiramisu');
  });
});
