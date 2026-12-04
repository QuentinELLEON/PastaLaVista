import { getCandidates } from './candidates';
import { applyCartFilters, applyMandatoryFilters } from './filters';
import { applyRuleLimits, selectSuggestions } from './policy';
import { rankByCandidateOrder, rankEligible, type SuggestionRanker } from './ranking';
import type { SuggestionEngine } from './types';

/**
 * Moteur unique (L34) : candidats des règles de l'emplacement → filtres obligatoires → filtres
 * du panier → plafond de chaque règle → classement interchangeable → politique de l'emplacement.
 */
export function createSuggestionEngine(
  rank: SuggestionRanker = rankByCandidateOrder,
): SuggestionEngine {
  return {
    suggest(input) {
      const candidates = getCandidates(input);
      const allowed = applyMandatoryFilters(candidates, input);
      const eligible = applyRuleLimits(applyCartFilters(allowed, input), input);
      return selectSuggestions(rankEligible(eligible, input.mode, rank), input);
    },
  };
}

export const suggestionEngine = createSuggestionEngine();
