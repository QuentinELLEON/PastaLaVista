import { getCandidates } from './candidates';
import { applyCartFilters, applyMandatoryFilters } from './filters';
import { selectStepOffer } from './policy';
import { rankByCandidateOrder, rankEligible, type SuggestionRanker } from './ranking';
import type { SuggestionEngine } from './types';

export function createSuggestionEngine(
  rank: SuggestionRanker = rankByCandidateOrder,
): SuggestionEngine {
  return {
    suggest(input) {
      const candidates = getCandidates(input);
      const allowed = applyMandatoryFilters(candidates, input);
      const eligible = applyCartFilters(allowed, input);
      return selectStepOffer(rankEligible(eligible, input.mode, rank), input);
    },
  };
}

export const suggestionEngine = createSuggestionEngine();
