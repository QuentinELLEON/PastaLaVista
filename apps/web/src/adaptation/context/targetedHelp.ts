import type { Difficulty } from '../../usermodel/detectors/difficulty';
import { findTargetedHelpRule, type TargetedHelpRule } from '../rules/targetedHelp.data';

export interface ActiveHelp {
  rule: TargetedHelpRule;
  point: Difficulty['point'];
}

export interface TargetedHelpState {
  /** Une seule aide à la fois. */
  current: ActiveHelp | null;
  /** Aides refermées ou suivies : elles ne reviennent pas pendant la session. */
  dismissed: readonly string[];
}

export const INITIAL_TARGETED_HELP: TargetedHelpState = { current: null, dismissed: [] };

export type TargetedHelpEvent =
  | { type: 'detected'; difficulty: Difficulty }
  | { type: 'closed' }
  /** Écran quitté, ou autre aide à l'écran : le conseil n'a plus lieu d'être. */
  | { type: 'withdrawn' }
  | { type: 'sessionEnded' };

export function targetedHelpReducer(
  state: TargetedHelpState,
  event: TargetedHelpEvent,
): TargetedHelpState {
  switch (event.type) {
    case 'detected': {
      if (state.current) return state;
      const rule = findTargetedHelpRule(event.difficulty);
      if (!rule || state.dismissed.includes(rule.id)) return state;
      return { ...state, current: { rule, point: event.difficulty.point } };
    }
    case 'closed':
      return state.current
        ? { current: null, dismissed: [...state.dismissed, state.current.rule.id] }
        : state;
    case 'withdrawn':
      return state.current ? { ...state, current: null } : state;
    case 'sessionEnded':
      return INITIAL_TARGETED_HELP;
  }
}
