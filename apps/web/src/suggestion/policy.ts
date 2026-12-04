import type { OfferId, ProductDto } from '@pastalavista/shared';
import type { Suggestion, SuggestionCandidate, SuggestionInput } from './types';

function toSuggestion(
  first: SuggestionCandidate,
  products: ProductDto[],
  { placement }: SuggestionInput,
): Suggestion {
  const common = {
    id: `${placement}:${first.ruleId}:${first.productId}`,
    placement,
    products,
    reason: first.reason,
    ruleId: first.ruleId,
  };
  if (first.kind === 'protein')
    return { ...common, kind: 'protein', targetLineId: first.targetLineId, offerId: null };
  if (first.kind === 'offer')
    return { ...common, kind: 'offer', targetLineId: null, offerId: first.productId as OfferId };
  return { ...common, kind: first.kind, targetLineId: null, offerId: null };
}

const maxOfRule = (input: SuggestionInput, ruleId: string) =>
  input.policy.rules.find((rule) => rule.id === ruleId)?.maxItems ?? 1;

/**
 * Chaque règle apporte au plus `maxItems` candidats admis, avant le classement : un doublon entre
 * deux règles (affinité et populaires) ne prive pas la suivante (découverte) de sa place.
 */
export function applyRuleLimits(
  eligible: readonly SuggestionCandidate[],
  input: SuggestionInput,
): SuggestionCandidate[] {
  const perRule = new Map<string, number>();
  return eligible.filter((candidate) => {
    const used = perRule.get(candidate.ruleId) ?? 0;
    if (used >= maxOfRule(input, candidate.ruleId)) return false;
    perRule.set(candidate.ruleId, used + 1);
    return true;
  });
}

/** Onglet « Pour vous » : une tuile par produit, chacune avec sa raison, plafonnées en tout. */
function selectTiles(ranked: readonly SuggestionCandidate[], input: SuggestionInput): Suggestion[] {
  return ranked.slice(0, input.policy.limits[input.placement]).flatMap((candidate) => {
    const product = input.catalog.byId.get(candidate.productId);
    return product ? [toSuggestion(candidate, [product], input)] : [];
  });
}

/**
 * Après un ajout ou avant de payer : un seul bloc, d'un seul type. Le mode générique montre
 * plusieurs choix de ce type, les autres modes un seul ; l'offre remplace tout le reste.
 */
function selectStepOffer(
  ranked: readonly SuggestionCandidate[],
  input: SuggestionInput,
): Suggestion[] {
  const first = ranked[0];
  if (!first) return [];
  if (first.kind === 'offer') return [toSuggestion(first, [], input)];

  const limit = Math.min(input.policy.limits[input.placement], maxOfRule(input, first.ruleId));
  const choices =
    input.mode === 'generic'
      ? ranked.filter((candidate) => candidate.ruleId === first.ruleId).slice(0, limit)
      : [first];
  const products = choices.flatMap(({ productId }) => {
    const product = input.catalog.byId.get(productId);
    return product ? [product] : [];
  });
  return products.length === 0 ? [] : [toSuggestion(first, products, input)];
}

export function selectSuggestions(
  ranked: readonly SuggestionCandidate[],
  input: SuggestionInput,
): Suggestion[] {
  if (input.stepClosed) return [];
  return input.placement === 'for-you'
    ? selectTiles(ranked, input)
    : selectStepOffer(ranked, input);
}
