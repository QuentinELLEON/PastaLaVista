import type { Catalog } from '../domain/catalog/catalog';
import { createSuggestionEngine, suggestionEngine } from './engine';
import type { SuggestionCandidate, SuggestionEngine } from './types';

// L'offre décidée par les règles garde sa place ; les garnitures passent devant le reste.
const KIND_ORDER = (candidate: SuggestionCandidate) =>
  candidate.kind === 'offer' ? 0 : candidate.kind === 'topping' ? 1 : 2;

export function engineForProteinMode(enabled: boolean, catalog: Catalog): SuggestionEngine {
  const grams = (candidate: SuggestionCandidate) =>
    candidate.kind === 'topping' ? (catalog.byId.get(candidate.productId)?.proteinG ?? 0) : 0;
  return enabled
    ? createSuggestionEngine((eligible) =>
        eligible
          .toSorted((a, b) => KIND_ORDER(a) - KIND_ORDER(b) || grams(b) - grams(a))
          .map((candidate) => candidate.productId),
      )
    : suggestionEngine;
}
