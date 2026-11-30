/**
 * Réglages de la CAPTURE : ce qui est assez net pour être noté. Les seuils qui déclenchent une
 * réaction appartiennent à la couche d'adaptation. Hypothèses à calibrer.
 */
export const SENSING_CONFIG = {
  /** Deux appuis sont « répétés » s'ils sont proches dans le temps et dans l'espace. */
  repeatWindowMs: 1000,
  repeatRadiusPx: 24,
  /** Mouvement en dessous duquel un changement de sens est ignoré. */
  scrollNoisePx: 24,
  /** Un retrait est « rapide » dans ce délai après l'ajout. */
  quickRemoveWindowMs: 15_000,
  /** Part visible d'une section, et durée minimale pour la noter. */
  sectionVisibleRatio: 0.5,
  minSectionVisibleMs: 500,
  /** Nombre d'événements gardés en mémoire. */
  maxEvents: 200,
  maxTargetLabelLength: 40,
} as const;

export type SensingConfig = typeof SENSING_CONFIG;

/** Zones dont les appuis ne disent rien du client : outils de démonstration, aide, inactivité. */
export const IGNORED_ZONES_SELECTOR =
  '[data-dev-tools], [data-help-offer], [data-inactivity-warning], [data-sense-ignore]';
/** Éléments sur lesquels des appuis rapprochés sont normaux : quantités, ajout au panier, saisie. */
export const REPEATABLE_SELECTOR = '[data-sense-repeatable], input, textarea';
export const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, label, [role="button"]';
export const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"]';
