import type { SuggestionCandidate, SuggestionInput } from './types';

export function applyMandatoryFilters(
  candidates: readonly SuggestionCandidate[],
  { mandatoryFilters = [] }: SuggestionInput,
): SuggestionCandidate[] {
  return candidates.filter((candidate) => mandatoryFilters.every((allows) => allows(candidate)));
}

/** Jamais un produit déjà au panier, jamais un type refusé dans la session (hors onglet). */
export function applyCartFilters(
  candidates: readonly SuggestionCandidate[],
  { catalog, cart, declined, placement }: SuggestionInput,
): SuggestionCandidate[] {
  return candidates.filter((candidate) => {
    // L'onglet « Pour vous » est une rubrique que le client ouvre : un refus ailleurs ne la vide pas
    if (placement !== 'for-you' && declined?.has(candidate.kind)) return false;
    if (candidate.kind === 'offer') return true;
    if (!catalog.byId.has(candidate.productId)) return false;
    if (candidate.kind !== 'topping') {
      return !cart.some((line) => line.productId === candidate.productId);
    }
    const target = cart.find((line) => line.id === candidate.targetLineId);
    return (
      target !== undefined &&
      !target.options.some((option) => option.productId === candidate.productId)
    );
  });
}
