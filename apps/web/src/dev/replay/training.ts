import { modelInputs } from '../../adaptation/context/guidanceScorer';
import { SignalCollector } from '../../adaptation/context/signalCollector';
import { DIFFICULTY_CONFIG } from '../../adaptation/rules/ai.config';
import {
  FEATURE_NAMES,
  extractFeatures,
  sigmoid,
  type Features,
  type LogisticModel,
} from '../../usermodel/detectors/difficultyModel';
import { TRAINING_PROFILES, simulateSessions, type SimulatedSession } from './simulatedSessions';
import { playSession } from './playSession';

export const TRAINING_SEED = 20261214;
const SESSIONS_PER_PROFILE = 120;
const EPOCHS = 2000;
const LEARNING_RATE = 0.8;
/** Régularisation : des poids modestes, donc lisibles. */
const PENALTY = 0.002;
const DECIMALS = 4;

interface Sample {
  features: Features;
  label: number;
}

/** Un exemple à chaque changement d'écran : ce que l'application saurait à cet instant. */
function samplesOf(session: SimulatedSession): Sample[] {
  const samples: Sample[] = [];
  let now = 0;
  const collector = new SignalCollector(() => now);
  playSession(session, collector, (event) => {
    now = event.at;
    return () => {
      if (event.type !== 'screenDwell') return;
      const features = extractFeatures(modelInputs(collector.snapshot()), DIFFICULTY_CONFIG);
      samples.push({ features, label: session.needsHelp ? 1 : 0 });
    };
  });
  return samples;
}

/** Régression logistique par descente de gradient : déterministe pour une graine donnée. */
export function trainDifficultyModel(seed: number = TRAINING_SEED): LogisticModel {
  const sessions = simulateSessions(TRAINING_PROFILES, SESSIONS_PER_PROFILE, seed);
  const samples = sessions.flatMap(samplesOf);
  let bias = 0;
  const weights = Object.fromEntries(FEATURE_NAMES.map((name) => [name, 0])) as Features;
  for (let epoch = 0; epoch < EPOCHS; epoch += 1) {
    let biasGradient = 0;
    const gradient = Object.fromEntries(FEATURE_NAMES.map((name) => [name, 0])) as Features;
    for (const { features, label } of samples) {
      const z = FEATURE_NAMES.reduce((sum, name) => sum + features[name] * weights[name], bias);
      const error = sigmoid(z) - label;
      biasGradient += error;
      for (const name of FEATURE_NAMES) gradient[name] += error * features[name];
    }
    bias -= (LEARNING_RATE * biasGradient) / samples.length;
    for (const name of FEATURE_NAMES) {
      weights[name] -= LEARNING_RATE * (gradient[name] / samples.length + PENALTY * weights[name]);
    }
  }
  const rounded = (value: number) => Number(value.toFixed(DECIMALS));
  return {
    bias: rounded(bias),
    weights: Object.fromEntries(
      FEATURE_NAMES.map((name) => [name, rounded(weights[name])]),
    ) as Features,
  };
}
