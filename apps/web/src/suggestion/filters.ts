import type { SuggestionCandidate, SuggestionInput } from './types';

export function applyMandatoryFilters(
  candidates: readonly SuggestionCandidate[],
  { mandatoryFilters = [] }: SuggestionInput,
): SuggestionCandidate[] {
  return candidates.filter((candidate) => mandatoryFilters.every((allows) => allows(candidate)));
}

export function applyCartFilters(
  candidates: readonly SuggestionCandidate[],
  { catalog, cart, declinedOffers }: SuggestionInput,
): SuggestionCandidate[] {
  return candidates.filter((candidate) => {
    if (!catalog.byId.has(candidate.productId) || declinedOffers?.has(candidate.kind)) return false;
    if (candidate.kind === 'drink') {
      return !cart.some((line) => line.productId === candidate.productId);
    }
    const target = cart.find((line) => line.id === candidate.targetLineId);
    return (
      target !== undefined &&
      !target.options.some((option) => option.productId === candidate.productId)
    );
  });
}
