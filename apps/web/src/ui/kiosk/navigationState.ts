import type { Location } from 'react-router-dom';

/** Écran d'où l'on vient, pour que « Retour » y ramène (état de navigation du routeur). */
export interface ReturnState {
  from: string;
  fromState?: unknown;
}

export function returnStateFrom(location: Location): ReturnState {
  return { from: location.pathname, fromState: location.state };
}

/** L'état de navigation vient de l'extérieur du composant : on le valide avant de s'en servir. */
export function readReturnState(state: unknown): ReturnState | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) return null;
  const { from } = state;
  if (typeof from !== 'string' || !from.startsWith('/kiosk')) return null;
  return { from, fromState: 'fromState' in state ? state.fromState : undefined };
}
