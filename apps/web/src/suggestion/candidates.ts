import type { OrderLine, ProductDto, ProductKind } from '@pastalavista/shared';
import {
  POPULAR_CATEGORY_ID,
  productsOfCategory,
  productsOfKind,
  type Catalog,
} from '../domain/catalog/catalog';
import { affinityMatches } from './affinity';
import type {
  SuggestionCandidate,
  SuggestionInput,
  SuggestionReason,
  SuggestionRule,
} from './types';

// L'ordre historique privilégie le supplément le moins cher.
const PROTEIN_PRODUCT_IDS = ['top-oeuf', 'top-thon', 'top-poulet'];

const KIND_BY_PRODUCT: Partial<Record<ProductKind, 'drink' | 'dessert'>> = {
  drink: 'drink',
  dessert: 'dessert',
};

function productCandidate(product: ProductDto, rule: SuggestionRule): SuggestionCandidate {
  return {
    kind: KIND_BY_PRODUCT[product.kind] ?? 'product',
    productId: product.id,
    targetLineId: null,
    reason: rule.reason,
    ruleId: rule.id,
  };
}

/** Le panier contient ce type de produit, seul ou dans une formule. */
export function cartIncludesKind(
  cart: readonly OrderLine[],
  catalog: Catalog,
  kind: ProductKind,
): boolean {
  return cart.some((line) => {
    const product = catalog.byId.get(line.productId);
    if (product?.kind === kind) return true;
    return (product?.compositionItems ?? []).some(
      (item) => catalog.byId.get(item.productId)?.kind === kind,
    );
  });
}

/** Plat visé par une garniture : celui qui vient d'être ajouté, sinon le dernier du panier. */
function targetPlate({ cart, catalog, targetLineId }: SuggestionInput): OrderLine | undefined {
  const isPlate = (line: OrderLine) => {
    const kind = catalog.byId.get(line.productId)?.kind;
    return kind === 'pasta' || kind === 'composition';
  };
  const chosen = cart.find((line) => line.id === targetLineId);
  return chosen && isPlate(chosen) ? chosen : cart.findLast(isPlate);
}

type Source = (input: SuggestionInput, rule: SuggestionRule) => SuggestionCandidate[];

const SOURCES: Record<SuggestionReason, Source> = {
  affinity: (input, rule) =>
    input.affinity
      ? affinityMatches(input.affinity, input.catalog).map((product) =>
          productCandidate(product, rule),
        )
      : [],
  popular: ({ catalog }, rule) =>
    productsOfCategory(catalog, POPULAR_CATEGORY_ID).map((product) =>
      productCandidate(product, rule),
    ),
  discovery: ({ catalog }, rule) =>
    [...productsOfKind(catalog, 'dessert'), ...productsOfKind(catalog, 'formula')].map((product) =>
      productCandidate(product, rule),
    ),
  'group-offer': ({ groupOffer }, rule) =>
    groupOffer
      ? [
          {
            kind: 'offer',
            productId: groupOffer,
            targetLineId: null,
            reason: rule.reason,
            ruleId: rule.id,
          },
        ]
      : [],
  'additional-protein': (input, rule) => {
    const target = targetPlate(input);
    if (!target) return [];
    return PROTEIN_PRODUCT_IDS.map((productId) => ({
      kind: 'protein',
      productId,
      targetLineId: target.id,
      reason: rule.reason,
      ruleId: rule.id,
    }));
  },
  'complementary-drink': ({ catalog }, rule) =>
    productsOfKind(catalog, 'drink').map((product) => productCandidate(product, rule)),
  'complementary-dessert': ({ catalog }, rule) =>
    productsOfKind(catalog, 'dessert').map((product) => productCandidate(product, rule)),
};

/** Candidats de l'emplacement, dans l'ordre des règles qui s'appliquent. */
export function getCandidates(input: SuggestionInput): SuggestionCandidate[] {
  const { placement, policy, mode, cart, catalog } = input;
  return policy.rules
    .filter(
      (rule) =>
        rule.placement === placement &&
        (!rule.modes || rule.modes.includes(mode)) &&
        !(rule.skipWhenCartHas && cartIncludesKind(cart, catalog, rule.skipWhenCartHas)),
    )
    .flatMap((rule) => SOURCES[rule.reason](input, rule));
}
