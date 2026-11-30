import type { SuggestionCandidate, SuggestionMode } from './types';

export type SuggestionRanker = (
  eligible: readonly SuggestionCandidate[],
  mode: SuggestionMode,
) => readonly string[];

// La liste est déjà dans l'ordre historique du catalogue et des priorités protéinées.
export const rankByCandidateOrder: SuggestionRanker = (eligible) =>
  eligible.map((candidate) => candidate.productId);

export function rankEligible(
  eligible: SuggestionCandidate[],
  mode: SuggestionMode,
  rank: SuggestionRanker,
): SuggestionCandidate[] {
  const byId = new Map(eligible.map((candidate) => [candidate.productId, candidate]));
  return Array.from(
    new Set(rank(Object.freeze(eligible.map((candidate) => Object.freeze(candidate))), mode)),
  ).flatMap((id) => {
    const candidate = byId.get(id);
    return candidate ? [candidate] : [];
  });
}
