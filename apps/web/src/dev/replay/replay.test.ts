import { afterEach, describe, expect, it, vi } from 'vitest';
import { DIFFICULTY_MODEL } from '../../usermodel/detectors/difficultyModel.weights';
import { AI_CHAIN, RULES_CHAIN, replaySession } from './replay';
import { compareChains, evaluationSessions } from './report';
import { EVALUATION_PROFILES, simulateSessions } from './simulatedSessions';
import { TRAINING_SEED, trainDifficultyModel } from './training';

const TRAINING_TIMEOUT_MS = 60_000;

describe('rejeu des deux solutions sur des sessions simulées', () => {
  afterEach(() => vi.unstubAllGlobals());

  it(
    'les poids versionnés sont ceux que la graine redonne',
    () => {
      const { bias, weights } = DIFFICULTY_MODEL;
      expect(trainDifficultyModel(TRAINING_SEED)).toEqual({ bias, weights });
    },
    TRAINING_TIMEOUT_MS,
  );

  it('même graine : mêmes traces et mêmes résultats', () => {
    const [first] = simulateSessions(EVALUATION_PROFILES, 1, 7);
    const [again] = simulateSessions(EVALUATION_PROFILES, 1, 7);
    expect(again).toEqual(first);
    for (const chain of [RULES_CHAIN, AI_CHAIN]) {
      const { offerAtAction, finalConfig } = replaySession(first!, chain);
      expect(replaySession(again!, chain)).toMatchObject({ offerAtAction, finalConfig });
    }
  });

  it('n’envoie rien : aucune requête pendant le rejeu', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    compareChains(evaluationSessions().slice(0, 50));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('aucune des deux n’offre d’aide à un client lent sans erreur', () => {
    const slow = evaluationSessions().filter((s) => s.name === 'lent sans erreur');
    expect(slow.length).toBeGreaterThan(0);
    for (const session of slow) {
      for (const chain of [RULES_CHAIN, AI_CHAIN]) {
        expect(replaySession(session, chain).offerAtAction).toBeNull();
      }
    }
  });

  it('les IHM générées passent toutes la validation', () => {
    expect(compareChains().ai.rejected).toBe(0);
  });
});
