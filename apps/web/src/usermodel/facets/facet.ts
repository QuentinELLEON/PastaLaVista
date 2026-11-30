import type { Facet, FacetSource } from './types';

const CERTAIN = 1;

/** Valeur proposée par une observation, avant arbitrage ; `since` est fixé par le modèle. */
export function facet<T>(
  value: T,
  source: FacetSource,
  evidence: readonly string[] = [],
  confidence = CERTAIN,
): Facet<T> {
  return { value, source, confidence, evidence, since: 0 };
}

/** Valeur de départ : rien n'a encore été choisi, su ni déduit. */
export function defaultFacet<T>(value: T): Facet<T> {
  return facet(value, 'default');
}
