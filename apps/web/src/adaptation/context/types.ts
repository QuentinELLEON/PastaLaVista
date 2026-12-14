import type {
  Device,
  DisplaySettings,
  DraftProblem,
  FactName,
  GuidanceMode,
  HelpAnswer,
  Locale,
} from '@pastalavista/shared';
import type { UserModel } from '../../usermodel/facets/types';
import type { ActionDelay } from '../../usermodel/detectors/actionTiming';

/** Signaux de comportement : conservés le temps de la session seulement, jamais rattachés à une personne. */
export interface Signals {
  actionDelays: ActionDelay[];
  cleanActionDelays: ActionDelay[];
  backAndForth: number;
  missedTaps: number;
  screenDwellMs: number;
  /** Autres accrocs, lus par le modèle de difficulté (N1) ; le score à règles les ignore. */
  stumbles: Stumbles;
}

export interface Stumbles {
  repeatedTaps: number;
  disabledTaps: number;
  scrollReversals: number;
  quickRemoves: number;
  rejectedCodes: number;
}

export const NO_STUMBLES: Stumbles = {
  repeatedTaps: 0,
  disabledTaps: 0,
  scrollReversals: 0,
  quickRemoves: 0,
  rejectedCodes: 0,
};

/**
 * Contexte d'usage normalisé : entrée du moteur d'adaptation. Il réunit les observations
 * et `user`, le modèle à dimensions indépendantes qui en est déduit. Le dispositif,
 * l'état de la commande et l'accessibilité restent à côté de ce modèle.
 */
export interface Context {
  user: UserModel;
  device: Device;
  language: Locale;
  customerId: string | null;
  customerOrderCount: number;
  signals: Signals;
  guidanceScore: number;
  /** Score à la dernière frontière d'étape : ce que l'IHM générée a le droit de suivre. */
  appliedScore?: number;
  guidanceMode: GuidanceMode;
  helpAnswer: HelpAnswer;
  helpRequested: boolean;
  highContrast: boolean;
  /** Réglages d'écran demandés par le client, ou devinés puis acceptés. */
  requested: DisplaySettings;
  handoverReceived: boolean;
  draftProblem: DraftProblem;
  /** Le client a masqué les commandes kcal/protéines (choix explicite). */
  nutritionControlsDismissed: boolean;
  /** Le client a touché aux filtres alimentaires pendant la session (choix explicite). */
  dietaryFiltersUsed: boolean;
  /**
   * Un produit sans gluten est dans l'assiette ou le panier. Il sert seulement à montrer les
   * filtres, jamais à en cocher un : on ne déduit aucune allergie ni aucun régime (D4, D9).
   */
  glutenFreeChosen: boolean;
}

export type Facts = Record<FactName, string | number | boolean>;

/** Aplatit le contexte en faits évaluables par les règles. */
export function toFacts(context: Context): Facts {
  return {
    device: context.device,
    language: context.language,
    customerOrderCount: context.customerOrderCount,
    guidanceScore: context.guidanceScore,
    guidanceMode: context.guidanceMode,
    pace: context.user.pace.value,
    party: context.user.party.value,
    helpAnswer: context.helpAnswer,
    helpRequested: context.helpRequested,
    highContrast: context.highContrast,
    requestedDensity: context.requested.density ?? 'none',
    requestedJourney: context.requested.journey ?? 'none',
    requestedDescriptions: context.requested.showDescriptions ?? 'none',
    requestedNutrition: context.requested.showNutrition ?? 'none',
    requestedTextScale: context.requested.textScale ?? 'none',
    requestedTheme: context.requested.theme ?? 'none',
    handoverReceived: context.handoverReceived,
    draftProblem: context.draftProblem,
    proteinAffinity: context.user.affinities.value.some((affinity) => affinity.protein),
    nutritionExplicit: context.user.nutrition.source === 'explicit',
    nutritionDisplay: context.user.nutrition.value,
    // Tendance végé ou viande déduite (D4) : elle oriente les suggestions, jamais un filtre
    foodTendency:
      context.user.affinities.value.find((affinity) => affinity.tendency !== null)?.tendency ??
      'none',
    nutritionControlsDismissed: context.nutritionControlsDismissed,
    dietaryFiltersUsed: context.dietaryFiltersUsed,
    glutenFreeChosen: context.glutenFreeChosen,
  };
}

export const EMPTY_SIGNALS: Signals = {
  actionDelays: [],
  cleanActionDelays: [],
  backAndForth: 0,
  missedTaps: 0,
  screenDwellMs: 0,
  stumbles: NO_STUMBLES,
};
