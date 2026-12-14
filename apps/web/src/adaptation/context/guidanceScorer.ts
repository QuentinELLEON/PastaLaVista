import type { Locale } from '@pastalavista/shared';
import {
  estimateDifficulty,
  type DifficultyEstimate,
  type DifficultyInputs,
  type LogisticModel,
} from '../../usermodel/detectors/difficultyModel';
import { DIFFICULTY_MODEL } from '../../usermodel/detectors/difficultyModel.weights';
import { DIFFICULTY_CONFIG } from '../rules/ai.config';
import { computeGuidanceScore } from './guidance';
import type { Signals } from './types';

/** Score de guidage dans [0, 1] : la même question, posée aux règles ou au modèle. */
export type GuidanceScorer = (signals: Signals, language: Locale) => number;

export const rulesScorer: GuidanceScorer = (signals, language) =>
  computeGuidanceScore(signals, language).score;

export function modelInputs(signals: Signals): DifficultyInputs {
  return {
    actionDelays: signals.actionDelays,
    backAndForth: signals.backAndForth,
    missedTaps: signals.missedTaps,
    ...signals.stumbles,
  };
}

export function explainDifficulty(
  signals: Signals,
  model: LogisticModel = DIFFICULTY_MODEL,
): DifficultyEstimate | null {
  return estimateDifficulty(modelInputs(signals), model, DIFFICULTY_CONFIG);
}

/** La langue n'entre pas dans le modèle (D5) ; poids inutilisables : retour au score à règles. */
export function createModelScorer(model: LogisticModel = DIFFICULTY_MODEL): GuidanceScorer {
  return (signals, language) =>
    explainDifficulty(signals, model)?.probability ?? rulesScorer(signals, language);
}
