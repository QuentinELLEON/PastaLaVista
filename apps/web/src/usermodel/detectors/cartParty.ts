import type { Party } from '../../sensing/presence/PresenceSensor';

export interface CartPartyThresholds {
  /** Nombre de plats à partir duquel le client est jugé accompagné. */
  enterDishes: number;
  /** Nombre de plats à partir duquel (et en dessous) il ne l'est plus. */
  exitDishes: number;
}

/**
 * Groupe déduit du panier, sans rien demander : plusieurs plats laissent penser que le client
 * commande pour plusieurs personnes. Seuils d'entrée et de sortie distincts (hystérésis) ; le
 * panier ne dit jamais « seul », il laisse alors la valeur inconnue.
 */
export function detectPartyFromCart(
  dishes: number,
  previous: Party,
  thresholds: CartPartyThresholds,
): Party {
  if (previous === 'accompanied') return dishes > thresholds.exitDishes ? 'accompanied' : 'unknown';
  return dishes >= thresholds.enterDishes ? 'accompanied' : 'unknown';
}
