import type { GuidanceMode, HelpAnswer, UiConfig } from '@pastalavista/shared';
import { INITIAL_HYSTERESIS, nextGuidanceState } from '../../adaptation/context/guidance';
import {
  createModelScorer,
  rulesScorer,
  type GuidanceScorer,
} from '../../adaptation/context/guidanceScorer';
import { SignalCollector } from '../../adaptation/context/signalCollector';
import type { Context } from '../../adaptation/context/types';
import { StaticRulesEngine, type AdaptationEngine } from '../../adaptation/engine/engine';
import { GenerativeUiEngine } from '../../adaptation/engine/generative/generativeEngine';
import { USER_MODEL_CONFIG } from '../../adaptation/rules/thresholds.config';
import { deriveUserModel } from '../../usermodel/deriveUserModel';
import { playSession } from './playSession';
import type { SimulatedSession } from './simulatedSessions';

/** Les deux solutions comparées : mêmes événements, même horloge simulée. */
export interface Chain {
  score: GuidanceScorer;
  engine: AdaptationEngine;
}

export const RULES_CHAIN: Chain = { score: rulesScorer, engine: new StaticRulesEngine() };
export const AI_CHAIN: Chain = { score: createModelScorer(), engine: new GenerativeUiEngine() };

export interface ReplayResult {
  offerAtAction: number | null;
  offerAtSeconds: number | null;
  finalConfig: UiConfig;
  /** Propositions du générateur refusées par la validation (jamais affichées). */
  rejected: number;
  decisions: number;
  decisionMs: number;
}

/** Rejoue un parcours de borne. Le client simulé accepte l'aide s'il en a besoin, sinon refuse. */
export function replaySession(session: SimulatedSession, chain: Chain): ReplayResult {
  let now = 0;
  let actions = 0;
  let hysteresis = INITIAL_HYSTERESIS;
  let applied: { mode: GuidanceMode; score: number } = { mode: 'standard', score: 0 };
  let helpAnswer: HelpAnswer = 'none';
  let previous: UiConfig | undefined;
  const result = { offerAtAction: null, offerAtSeconds: null, rejected: 0 } as ReplayResult;
  result.decisions = 0;
  result.decisionMs = 0;
  const collector = new SignalCollector(() => now);

  playSession(session, collector, (event) => {
    now = event.at;
    return () => {
      if (event.type === 'tap') actions += 1;
      const started = performance.now();
      const signals = collector.snapshot();
      const score = chain.score(signals, session.language);
      hysteresis = nextGuidanceState(hysteresis, score, now);
      if (event.type === 'screenDwell') applied = { mode: hysteresis.mode, score };
      const observations = {
        device: 'kiosk' as const,
        language: session.language,
        customerId: null,
        customerOrderCount: 0,
        guidanceScore: score,
        guidanceMode: applied.mode,
        helpAnswer,
      };
      const context: Context = {
        ...observations,
        user: deriveUserModel(
          { ...observations, cleanActionDelays: signals.cleanActionDelays },
          USER_MODEL_CONFIG,
          null,
          now,
        ),
        signals,
        appliedScore: applied.score,
        helpRequested: false,
        highContrast: false,
        requested: {},
        handoverReceived: false,
        draftProblem: 'none',
        nutritionControlsDismissed: false,
        dietaryFiltersUsed: false,
        glutenFreeChosen: false,
      };
      const explanation = chain.engine.explain?.(context, previous);
      const config = explanation?.config ?? chain.engine.decide(context, previous);
      result.decisionMs += performance.now() - started;
      result.decisions += 1;
      if (explanation?.generation?.rejected) result.rejected += 1;
      previous = config;
      result.finalConfig = config;
      if (config.dialogue.helpPrompt && result.offerAtAction === null) {
        result.offerAtAction = actions;
        result.offerAtSeconds = Math.round(now / 1000);
        helpAnswer = session.needsHelp ? 'accepted' : 'declined';
        // Une réponse explicite s'applique tout de suite
        if (session.needsHelp) applied = { mode: hysteresis.mode, score };
      }
    };
  });
  return result;
}
