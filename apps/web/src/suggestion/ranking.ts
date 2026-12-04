import type { SuggestionCandidate, SuggestionMode } from './types';

/** Classeur interchangeable : il ne peut que réordonner ou retirer des candidats déjà admis. */
export type SuggestionRanker = (
  eligible: readonly SuggestionCandidate[],
  mode: SuggestionMode,
) => readonly string[];

// La liste est déjà dans l'ordre des règles de l'emplacement.
export const rankByCandidateOrder: SuggestionRanker = (eligible) =>
  eligible.map((candidate) => candidate.productId);

export function rankEligible(
  eligible: SuggestionCandidate[],
  mode: SuggestionMode,
  rank: SuggestionRanker,
): SuggestionCandidate[] {
  // Un même produit peut venir de deux règles : la première (la plus précise) l'emporte
  const byId = new Map<string, SuggestionCandidate>();
  eligible.forEach((candidate) => {
    if (!byId.has(candidate.productId)) byId.set(candidate.productId, candidate);
  });
  const unique = [...byId.values()];
  return Array.from(
    new Set(rank(Object.freeze(unique.map((candidate) => Object.freeze(candidate))), mode)),
  ).flatMap((id) => {
    const candidate = byId.get(id);
    return candidate ? [candidate] : [];
  });
}
