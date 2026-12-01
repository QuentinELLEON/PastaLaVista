import type {
  Device,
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
}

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
  guidanceMode: GuidanceMode;
  helpAnswer: HelpAnswer;
  helpRequested: boolean;
  highContrast: boolean;
  handoverReceived: boolean;
  draftProblem: DraftProblem;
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
    handoverReceived: context.handoverReceived,
    draftProblem: context.draftProblem,
  };
}

export const EMPTY_SIGNALS: Signals = {
  actionDelays: [],
  cleanActionDelays: [],
  backAndForth: 0,
  missedTaps: 0,
  screenDwellMs: 0,
};
