import type { Party } from '../../sensing/presence/PresenceSensor';

export interface PresenceThresholds {
  enterMs: number;
  exitMs: number;
}

interface PresenceState {
  stable: Party;
  pending: { value: Party; since: number } | null;
}

export const INITIAL_PRESENCE: PresenceState = { stable: 'unknown', pending: null };

export function settlePresence(
  state: PresenceState,
  now: number,
  thresholds: PresenceThresholds,
): PresenceState {
  const { stable, pending } = state;
  const delay = stable === 'accompanied' ? thresholds.exitMs : thresholds.enterMs;
  return pending && now - pending.since >= delay ? { stable: pending.value, pending: null } : state;
}

export function observePresence(
  state: PresenceState,
  value: Party,
  now: number,
  thresholds: PresenceThresholds,
): PresenceState {
  // Un signal peut atteindre son seuil entre deux étapes, avant l'arrivée du suivant.
  const settled = settlePresence(state, now, thresholds);
  if (settled.pending?.value === value) return settled;
  return { ...settled, pending: value === settled.stable ? null : { value, since: now } };
}
