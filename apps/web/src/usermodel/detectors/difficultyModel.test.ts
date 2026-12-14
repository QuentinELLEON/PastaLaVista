import { describe, expect, it } from 'vitest';
import {
  FEATURE_NAMES,
  estimateDifficulty,
  type DifficultyInputs,
  type Features,
  type LogisticModel,
} from './difficultyModel';
import { DIFFICULTY_MODEL } from './difficultyModel.weights';

const config = {
  windowSize: 4,
  slownessSpan: 2,
  saturation: {
    backAndForth: 3,
    missedTaps: 3,
    repeatedTaps: 3,
    disabledTaps: 2,
    scrollReversals: 3,
    quickRemoves: 2,
    rejectedCodes: 2,
  },
  minObservations: 4,
  withoutErrorCap: 0.29,
};

const slow = Array.from({ length: 4 }, () => ({ delayMs: 9000, referenceMs: 3000 }));
const inputs = (overrides: Partial<DifficultyInputs> = {}): DifficultyInputs => ({
  actionDelays: slow,
  backAndForth: 0,
  missedTaps: 0,
  repeatedTaps: 0,
  disabledTaps: 0,
  scrollReversals: 0,
  quickRemoves: 0,
  rejectedCodes: 0,
  ...overrides,
});

/** Modèle poussé à l'extrême : sa probabilité vaut toujours 1. */
const alwaysSure: LogisticModel = {
  bias: 100,
  weights: Object.fromEntries(FEATURE_NAMES.map((name) => [name, 0])) as Features,
};

describe('modèle de difficulté (N1) et garde-fous', () => {
  it('ne conclut jamais sur la lenteur seule, même si le modèle en est sûr', () => {
    expect(estimateDifficulty(inputs(), alwaysSure, config)).toMatchObject({
      probability: config.withoutErrorCap,
      guard: 'no-error',
    });
  });

  it('ne décide pas avec trop peu d’observations', () => {
    const few = inputs({ actionDelays: [], missedTaps: 2 });
    expect(estimateDifficulty(few, alwaysSure, config)).toMatchObject({
      probability: 0,
      guard: 'too-few-observations',
    });
  });

  it('avec les poids appris, les accrocs font monter la probabilité et sont expliqués', () => {
    const calm = estimateDifficulty(inputs(), DIFFICULTY_MODEL, config);
    const lost = estimateDifficulty(
      inputs({ backAndForth: 3, disabledTaps: 2 }),
      DIFFICULTY_MODEL,
      config,
    );
    expect(calm?.probability).toBeLessThan(0.3);
    expect(lost?.probability).toBeGreaterThan(0.9);
    expect(lost?.contributions.disabledTaps).toBeGreaterThan(0);
  });

  it.each([
    ['un poids absent', { ...alwaysSure, weights: {} as Features }],
    ['un biais invalide', { ...alwaysSure, bias: Number.NaN }],
  ])('s’efface avec %s, pour laisser répondre les règles', (_label, model) => {
    expect(estimateDifficulty(inputs(), model, config)).toBeNull();
  });
});
