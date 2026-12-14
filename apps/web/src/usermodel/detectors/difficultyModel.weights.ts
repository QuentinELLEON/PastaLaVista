import type { LogisticModel } from './difficultyModel';

/**
 * Poids appris sur des SESSIONS SIMULÉES (graine fixe), pas sur des clients : ils réapprennent nos
 * hypothèses. Régénérer avec `npm run ai:report -w @pastalavista/web`.
 */
export const DIFFICULTY_MODEL: LogisticModel & { seed: number; trainedOn: string } = {
  seed: 20261214,
  trainedOn: '2026-12-14',
  bias: -2.8933,
  weights: {
    slowness: -0.1502,
    backAndForth: 3.5243,
    missedTaps: 2.1278,
    repeatedTaps: 2.1355,
    disabledTaps: 4.0904,
    scrollReversals: 0.2456,
    quickRemoves: 1.9962,
    rejectedCodes: 1.3145,
  },
};
