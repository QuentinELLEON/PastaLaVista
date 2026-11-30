import type { Catalog } from '../domain/catalog/catalog';
import { createSuggestionEngine, suggestionEngine } from './engine';
import type { SuggestionEngine } from './types';

export function engineForProteinMode(enabled: boolean, catalog: Catalog): SuggestionEngine {
  return enabled
    ? createSuggestionEngine((eligible) =>
        eligible
          .toSorted((a, b) => {
            if (a.kind !== b.kind) return a.kind === 'protein' ? -1 : 1;
            if (a.kind === 'drink') return 0;
            return (
              (catalog.byId.get(b.productId)?.proteinG ?? 0) -
              (catalog.byId.get(a.productId)?.proteinG ?? 0)
            );
          })
          .map((candidate) => candidate.productId),
      )
    : suggestionEngine;
}
