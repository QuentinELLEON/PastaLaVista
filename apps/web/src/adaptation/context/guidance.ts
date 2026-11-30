import { DEFAULT_LOCALE, type GuidanceMode, type Locale } from '@pastalavista/shared';
import { medianActionRatio } from '../../usermodel/detectors/actionTiming';
import { SCORE_EPSILON, THRESHOLDS, type Thresholds } from '../rules/thresholds.config';
import type { Signals } from './types';

export interface GuidanceScore {
  score: number;
  parts: { slowness: number; backAndForth: number; missedTaps: number; languageBonus: number };
}

/**
 * Lenteur RELATIVE : on attend une fenêtre complète d'actions, puis on compare le délai médian
 * au délai de référence de l'écran (un client qui lit simplement le menu n'est pas classé lent).
 */
export function isSlow(signals: Signals, thresholds: Thresholds = THRESHOLDS): boolean {
  const { windowSize, factor } = thresholds.slowness;
  const ratio = medianActionRatio(signals.actionDelays, windowSize);
  return ratio !== null && ratio > factor;
}

function saturate(count: number, saturationCount: number): number {
  return Math.min(count / saturationCount, 1);
}

/** Score de guidage dans [0, 1] à partir des interactions de la session. */
export function computeGuidanceScore(
  signals: Signals,
  language: Locale = DEFAULT_LOCALE,
  thresholds: Thresholds = THRESHOLDS,
): GuidanceScore {
  const { weights } = thresholds.guidance;
  const parts = {
    slowness: isSlow(signals, thresholds) ? 1 : 0,
    backAndForth: saturate(signals.backAndForth, thresholds.backAndForth.saturationCount),
    missedTaps: saturate(signals.missedTaps, thresholds.missedTaps.saturationCount),
    languageBonus: language === DEFAULT_LOCALE ? 0 : thresholds.guidance.languageBonus,
  };
  const score = Math.min(
    1,
    parts.slowness * weights.slowness +
      parts.backAndForth * weights.backAndForth +
      parts.missedTaps * weights.missedTaps +
      parts.languageBonus,
  );
  return { score, parts };
}

export interface HysteresisState {
  mode: GuidanceMode;
  /** Instant depuis lequel le score est sous le seuil de sortie (null si ce n'est pas le cas). */
  belowExitSinceMs: number | null;
}

export const INITIAL_HYSTERESIS: HysteresisState = { mode: 'standard', belowExitSinceMs: null };

/**
 * Hystérésis : on entre en mode guidé à `enterScore`, on en sort seulement quand le score reste
 * strictement sous `exitScore` pendant `exitStabilityMs`. Évite de basculer d'un mode à l'autre.
 */
export function nextGuidanceState(
  state: HysteresisState,
  score: number,
  nowMs: number,
  thresholds: Thresholds = THRESHOLDS,
): HysteresisState {
  const { enterScore, exitScore, exitStabilityMs } = thresholds.guidance;
  if (state.mode === 'standard') {
    return score >= enterScore - SCORE_EPSILON ? { mode: 'guided', belowExitSinceMs: null } : state;
  }
  if (score >= exitScore - SCORE_EPSILON) return { mode: 'guided', belowExitSinceMs: null };
  const since = state.belowExitSinceMs ?? nowMs;
  return nowMs - since >= exitStabilityMs
    ? { mode: 'standard', belowExitSinceMs: null }
    : { mode: 'guided', belowExitSinceMs: since };
}
