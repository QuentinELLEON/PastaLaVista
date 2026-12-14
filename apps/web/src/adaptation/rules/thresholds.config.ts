import type { KlmScreens } from '../../usermodel/klm/reference';

/**
 * Seuils et pondérations d'adaptation : AUCUNE de ces valeurs n'est codée dans un composant.
 * Ce sont des hypothèses de maquette à calibrer (voir docs/adaptation-alexei-lenteur.md).
 */
export const THRESHOLDS = {
  /** Nombre minimal de commandes pour être reconnu comme habitué (RU1). */
  regularMinOrders: 3,
  guidance: {
    /** Poids des signaux de comportement, avant le bonus de langue. */
    weights: { slowness: 0.4, backAndForth: 0.3, missedTaps: 0.3 },
    languageBonus: 0.1,
    /** Hystérésis : entrée à 0,6, sortie sous 0,3 tenue pendant la durée de stabilité. */
    enterScore: 0.6,
    exitScore: 0.3,
    exitStabilityMs: 20_000,
  },
  pace: { windowSize: 4, maximumRatio: 0.5 },
  slowness: {
    /** Nombre d'actions observées avant de conclure à la lenteur. */
    windowSize: 4,
    /** Lent = délai médian supérieur à 2 fois le délai de référence de l'écran. */
    factor: 2,
  },
  /** Nombre d'événements pour lequel le critère est considéré comme atteint (poids plein). */
  backAndForth: { saturationCount: 3 },
  missedTaps: { saturationCount: 3 },
  /** Appuis d'un parcours représentatif et hypothèses de lecture par écran. */
  klmScreens: {
    default: { choices: 1, confirmations: 0, readingMs: 3500 },
    home: { choices: 1, confirmations: 0, readingMs: 1500 },
    language: { choices: 1, confirmations: 1, readingMs: 2500 },
    concept: { choices: 0, confirmations: 1, readingMs: 6500 },
    menu: { choices: 1, confirmations: 0, readingMs: 5500 },
    compose: { choices: 1, confirmations: 1, readingMs: 9000 },
    'compose:toppings': { choices: 1, confirmations: 1, readingMs: 11_000 },
    'compose:review': { choices: 0, confirmations: 1, readingMs: 8500 },
    pay: { choices: 1, confirmations: 1, readingMs: 12_000 },
    retrieve: { choices: 1, confirmations: 1, readingMs: 6500 },
    done: { choices: 0, confirmations: 1, readingMs: 8500 },
    login: { choices: 0, confirmations: 1, readingMs: 3500 },
    recap: { choices: 1, confirmations: 1, readingMs: 8500 },
    ticket: { choices: 0, confirmations: 1, readingMs: 6500 },
    chat: { choices: 1, confirmations: 0, readingMs: 6500 },
  } satisfies KlmScreens,
  /**
   * Inactivité de la borne, panier vide ou non (L26) : 60 à 120 s puis au moins 20 s
   * d'avertissement d'après l'étude des bornes (docs/benchmark-bornes.md, 3.5).
   */
  inactivity: {
    standardMs: 60_000,
    guidedMs: 120_000,
    warningMs: 20_000,
  },
  /** Aide ciblée (A15) : seuils propres, sans effet sur le score de guidage. */
  difficulties: {
    repeatedTapCount: 3,
    repeatedTapSpanMs: 1000,
    disabledTapCount: 2,
    scrollReversalCount: 3,
    scrollReversalMinPx: 150,
    scrollWindowMs: 10_000,
    /** Un retrait n'est « rapide » que sous 15 s : réglage de la capture (sensing.config.ts). */
    quickRemoveCount: 2,
    rejectedCodeCount: 2,
  },
  /** Hypothèses de maquette pour le groupe : entrée à 3 s, sortie du groupe à 10 s. */
  presence: { enterMs: 3_000, exitMs: 10_000 },
  /**
   * Groupe déduit du panier (L33) : accompagné dès 2 plats (un plat en quantité 2 compte double),
   * de nouveau inconnu quand il n'en reste qu'un. Seuils distincts pour pouvoir élargir l'écart.
   */
  partyFromCart: { enterDishes: 2, exitDishes: 1 },
  /**
   * Suggestions (L34) : l'onglet « Pour vous » tient une rangée de tuiles (3 populaires et une
   * découverte, ou une affinité à la place d'un doublon) ; les autres emplacements suivent les
   * guides de bornes : au plus 3 cartes. Un client guidé voit 3 plats emblématiques (L35).
   */
  suggestions: { forYouMax: 4, afterAddMax: 3, checkoutMax: 3, guidedForYouMax: 3 },
  transitionMs: 300,
} as const;

export type Thresholds = typeof THRESHOLDS;

/** Seuils transmis au modèle utilisateur, qui n'importe rien de l'adaptation. */
export const USER_MODEL_CONFIG = {
  regularMinOrders: THRESHOLDS.regularMinOrders,
  guidanceEnterScore: THRESHOLDS.guidance.enterScore,
  pace: THRESHOLDS.pace,
};

/** Tolérance pour comparer les scores décimaux aux seuils. */
export const SCORE_EPSILON = 1e-9;

export function resolveThreshold(
  path: string,
  thresholds: Thresholds = THRESHOLDS,
): number | string | boolean {
  let current: unknown = thresholds;
  for (const key of path.split('.')) {
    if (typeof current !== 'object' || current === null || !(key in current)) {
      throw new Error(`Seuil inconnu : ${path}`);
    }
    current = (current as Record<string, unknown>)[key];
  }
  if (typeof current === 'object') throw new Error(`Seuil non scalaire : ${path}`);
  return current as number | string | boolean;
}
