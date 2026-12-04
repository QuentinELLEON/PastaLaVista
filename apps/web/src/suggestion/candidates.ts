import type { OrderLine, ProductDto, ProductKind } from '@pastalavista/shared';
import {
  POPULAR_CATEGORY_ID,
  productsOfCategory,
  productsOfKind,
  type Catalog,
} from '../domain/catalog/catalog';
import { foodTendency } from '../usermodel/detectors/affinity';
import { affinityMatches, sortByProtein } from './affinity';
import type {
  SuggestionCandidate,
  SuggestionInput,
  SuggestionReason,
  SuggestionRule,
  SuggestionStrategyId,
} from './types';

// L'ordre historique privilégie le supplément le moins cher.
const PROTEIN_PRODUCT_IDS = ['top-oeuf', 'top-thon', 'top-poulet'];

const KIND_BY_PRODUCT: Partial<Record<ProductKind, 'drink' | 'dessert'>> = {
  drink: 'drink',
  dessert: 'dessert',
};
const DISH_KINDS: readonly ProductKind[] = ['pasta', 'composition', 'formula'];
const ADDON_KINDS: readonly ProductKind[] = ['topping', 'extra'];
const READY_KINDS: readonly ProductKind[] = ['composition', 'formula', 'drink', 'dessert'];

function productCandidate(product: ProductDto, rule: SuggestionRule): SuggestionCandidate {
  return {
    kind: KIND_BY_PRODUCT[product.kind] ?? 'product',
    productId: product.id,
    targetLineId: null,
    reason: rule.reason,
    ruleId: rule.id,
    strategy: rule.strategy,
  };
}

function toppingCandidate(
  productId: string,
  targetLineId: string,
  rule: SuggestionRule,
): SuggestionCandidate {
  return {
    kind: 'topping',
    productId,
    targetLineId,
    reason: rule.reason,
    ruleId: rule.id,
    strategy: rule.strategy,
  };
}

const kindOf = (catalog: Catalog, productId: string) => catalog.byId.get(productId)?.kind;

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
      (item) => kindOf(catalog, item.productId) === kind,
    );
  });
}

/** Plat visé par une garniture : celui qui vient d'être ajouté, sinon le dernier du panier. */
function targetPlate({ cart, catalog, targetLineId }: SuggestionInput): OrderLine | undefined {
  const isPlate = (line: OrderLine) => {
    const kind = kindOf(catalog, line.productId);
    return kind === 'pasta' || kind === 'composition';
  };
  const chosen = cart.find((line) => line.id === targetLineId);
  return chosen && isPlate(chosen) ? chosen : cart.findLast(isPlate);
}

/** Identifiants rangés du plus fréquent au moins fréquent (à égalité, le premier vu d'abord). */
function byFrequency(ids: readonly string[]): string[] {
  const counts = new Map<string, number>();
  ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
}

function unitsOf(cart: readonly OrderLine[], catalog: Catalog, kinds: readonly ProductKind[]) {
  return cart
    .filter((line) => {
      const kind = kindOf(catalog, line.productId);
      return kind !== undefined && kinds.includes(kind);
    })
    .reduce((sum, line) => sum + line.quantity, 0);
}

type Source = (input: SuggestionInput, rule: SuggestionRule) => SuggestionCandidate[];

const productsSource =
  (pick: (input: SuggestionInput) => readonly ProductDto[]): Source =>
  (input, rule) =>
    pick(input).map((product) => productCandidate(product, rule));

const compositions = ({ catalog }: SuggestionInput) => productsOfKind(catalog, 'composition');

const SOURCES: Record<SuggestionReason, Source> = {
  affinity: productsSource(({ affinity, catalog }) =>
    affinity ? affinityMatches(affinity, catalog) : [],
  ),
  popular: productsSource(({ catalog }) => productsOfCategory(catalog, POPULAR_CATEGORY_ID)),
  signature: productsSource(({ catalog }) => productsOfCategory(catalog, POPULAR_CATEGORY_ID)),
  discovery: productsSource(({ catalog }) => [
    ...productsOfKind(catalog, 'dessert'),
    ...productsOfKind(catalog, 'formula'),
  ]),
  // Plats déjà commandés, du plus fréquent au moins fréquent
  reorder: productsSource(({ catalog, history = [] }) =>
    byFrequency(history.map((line) => line.productId)).flatMap((id) => {
      const product = catalog.byId.get(id);
      return product && READY_KINDS.includes(product.kind) ? [product] : [];
    }),
  ),
  'protein-rich': productsSource((input) => sortByProtein(compositions(input), input.catalog)),
  // À plusieurs : d'abord les compositions d'une autre tendance que celles déjà au panier
  variety: productsSource((input) => {
    const { cart, catalog } = input;
    const chosen = new Set(
      cart.flatMap((line) => {
        const product = catalog.byId.get(line.productId);
        return product ? [foodTendency(product, catalog.byId)] : [];
      }),
    );
    return compositions(input).toSorted(
      (a, b) =>
        Number(chosen.has(foodTendency(a, catalog.byId))) -
        Number(chosen.has(foodTendency(b, catalog.byId))),
    );
  }),
  tendency: productsSource((input) =>
    input.tendency
      ? compositions(input).filter(
          (product) => foodTendency(product, input.catalog.byId) === input.tendency,
        )
      : [],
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
            strategy: rule.strategy,
          },
        ]
      : [],
  'additional-protein': (input, rule) => {
    const target = targetPlate(input);
    return target
      ? PROTEIN_PRODUCT_IDS.map((productId) => toppingCandidate(productId, target.id, rule))
      : [];
  },
  'matching-topping': (input, rule) => {
    const target = targetPlate(input);
    if (!target || !input.tendency) return [];
    return productsOfKind(input.catalog, 'topping')
      .filter((product) => foodTendency(product, input.catalog.byId) === input.tendency)
      .map((product) => toppingCandidate(product.id, target.id, rule));
  },
  // Ce que le client ajoute d'habitude : extras sur ses plats, boissons et desserts commandés
  'usual-addon': (input, rule) => {
    const { catalog, history = [] } = input;
    const target = targetPlate(input);
    const ids = byFrequency(
      history.flatMap((line) => [
        line.productId,
        ...line.options.map((option) => option.productId),
      ]),
    );
    return ids.flatMap((id) => {
      const product = catalog.byId.get(id);
      if (!product) return [];
      if (ADDON_KINDS.includes(product.kind))
        return target ? [toppingCandidate(id, target.id, rule)] : [];
      return product.kind === 'drink' || product.kind === 'dessert'
        ? [productCandidate(product, rule)]
        : [];
    });
  },
  'drink-for-each': (input, rule) => {
    const { cart, catalog } = input;
    const drinks = unitsOf(cart, catalog, ['drink', 'formula']);
    return drinks < unitsOf(cart, catalog, DISH_KINDS)
      ? productsOfKind(catalog, 'drink').map((product) => productCandidate(product, rule))
      : [];
  },
  'complementary-drink': productsSource(({ catalog }) => productsOfKind(catalog, 'drink')),
  'complementary-dessert': productsSource(({ catalog }) => productsOfKind(catalog, 'dessert')),
};

/** Candidats d'une règle, rangés du plus au moins protéiné si la règle le demande. */
function ruleCandidates(input: SuggestionInput, rule: SuggestionRule): SuggestionCandidate[] {
  const candidates = SOURCES[rule.reason](input, rule);
  if (rule.order !== 'protein') return candidates;
  const products = candidates.flatMap(({ productId }) => {
    const product = input.catalog.byId.get(productId);
    return product ? [product] : [];
  });
  const rank = new Map(sortByProtein(products, input.catalog).map(({ id }, index) => [id, index]));
  return candidates.toSorted(
    (a, b) => (rank.get(a.productId) ?? Infinity) - (rank.get(b.productId) ?? Infinity),
  );
}

/** Stratégies qui s'appliquent : le standard, puis celles que l'adaptation a activées. */
export function activeStrategies(input: SuggestionInput): ReadonlySet<SuggestionStrategyId> {
  return new Set<SuggestionStrategyId>(['standard', ...(input.strategies ?? [])]);
}

/**
 * Candidats de l'emplacement : règles des stratégies actives, de la stratégie la plus prioritaire
 * à la moins prioritaire (ordre de la configuration), puis dans l'ordre des règles.
 */
export function getCandidates(input: SuggestionInput): SuggestionCandidate[] {
  const { placement, policy, mode, cart, catalog } = input;
  const active = activeStrategies(input);
  const priority = (strategy: SuggestionStrategyId) =>
    policy.strategies.findIndex(({ id }) => id === strategy);
  return policy.rules
    .filter(
      (rule) =>
        rule.placement === placement &&
        active.has(rule.strategy) &&
        (!rule.modes || rule.modes.includes(mode)) &&
        !(rule.skipWhenCartHas && cartIncludesKind(cart, catalog, rule.skipWhenCartHas)),
    )
    .toSorted((a, b) => priority(a.strategy) - priority(b.strategy))
    .flatMap((rule) => ruleCandidates(input, rule));
}
