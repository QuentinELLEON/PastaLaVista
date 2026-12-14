import { medianActionRatio, type ActionDelay } from './actionTiming';

/**
 * N1 : probabilité que le client soit en difficulté (régression logistique), suivie de garde-fous
 * que le modèle ne peut pas contourner. Fonctions pures, exécutées dans le navigateur.
 */

export const ERROR_FEATURES = [
  'backAndForth',
  'missedTaps',
  'repeatedTaps',
  'disabledTaps',
  'scrollReversals',
  'quickRemoves',
  'rejectedCodes',
] as const;
export const FEATURE_NAMES = ['slowness', ...ERROR_FEATURES] as const;
export type FeatureName = (typeof FEATURE_NAMES)[number];
export type Features = Record<FeatureName, number>;

export type DifficultyInputs = Record<(typeof ERROR_FEATURES)[number], number> & {
  actionDelays: readonly ActionDelay[];
};

export interface FeatureConfig {
  windowSize: number;
  slownessSpan: number;
  saturation: Record<(typeof ERROR_FEATURES)[number], number>;
}

export interface GuardConfig {
  minObservations: number;
  withoutErrorCap: number;
}

export interface LogisticModel {
  bias: number;
  weights: Features;
}

export interface DifficultyEstimate {
  probability: number;
  /** Part de chaque variable avant la fonction logistique : ce qui explique la décision. */
  contributions: Features;
  guard: 'too-few-observations' | 'no-error' | null;
}

/** Chaque variable est ramenée dans [0, 1]. */
export function extractFeatures(inputs: DifficultyInputs, config: FeatureConfig): Features {
  const ratio = medianActionRatio(inputs.actionDelays, config.windowSize) ?? 1;
  const features = {
    slowness: Math.min(Math.max(ratio - 1, 0) / config.slownessSpan, 1),
  } as Features;
  for (const name of ERROR_FEATURES) {
    features[name] = Math.min(inputs[name] / config.saturation[name], 1);
  }
  return features;
}

export const sigmoid = (value: number) => 1 / (1 + Math.exp(-value));

export function isUsableModel(model: LogisticModel): boolean {
  return [model.bias, ...FEATURE_NAMES.map((name) => model.weights[name])].every(Number.isFinite);
}

/** `null` si les poids sont absents ou invalides : l'appelant se replie sur les règles. */
export function estimateDifficulty(
  inputs: DifficultyInputs,
  model: LogisticModel,
  config: FeatureConfig & GuardConfig,
): DifficultyEstimate | null {
  if (!isUsableModel(model)) return null;
  const features = extractFeatures(inputs, config);
  const contributions = {} as Features;
  let sum = model.bias;
  for (const name of FEATURE_NAMES) {
    contributions[name] = features[name] * model.weights[name];
    sum += contributions[name];
  }
  const errors = ERROR_FEATURES.reduce((total, name) => total + inputs[name], 0);
  if (inputs.actionDelays.length + errors < config.minObservations) {
    return { probability: 0, contributions, guard: 'too-few-observations' };
  }
  const probability = sigmoid(sum);
  return errors === 0 && probability > config.withoutErrorCap
    ? { probability: config.withoutErrorCap, contributions, guard: 'no-error' }
    : { probability, contributions, guard: null };
}
