import type { Facet, FacetSource } from '../facets/types';

/** Un choix explicite l'emporte sur le compte, qui l'emporte sur une déduction. */
const SOURCE_RANK: Record<FacetSource, number> = {
  default: 0,
  inferred: 1,
  account: 2,
  explicit: 3,
};

/**
 * Choisit entre plusieurs valeurs d'une même dimension, quel que soit le sens
 * (activer ou désactiver). À source égale, la plus récente l'emporte.
 */
export function arbitrate<T>(
  fallback: Facet<T>,
  ...candidates: ReadonlyArray<Facet<T> | null>
): Facet<T> {
  return candidates.reduce<Facet<T>>((best, candidate) => {
    if (!candidate) return best;
    const difference = SOURCE_RANK[candidate.source] - SOURCE_RANK[best.source];
    return difference > 0 || (difference === 0 && candidate.since >= best.since) ? candidate : best;
  }, fallback);
}
