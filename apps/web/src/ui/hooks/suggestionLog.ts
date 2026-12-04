import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import type { Suggestion } from '../../suggestion/types';

/**
 * Suggestions réellement affichées, pour le panneau de développement (preuve de L34).
 * Mémoire seulement : rien ne quitte la session ni n'est journalisé.
 */
const shown = new Map<string, readonly Suggestion[]>();
const listeners = new Set<() => void>();
let snapshot: readonly Suggestion[] = [];

function publish() {
  const seen = new Set<string>();
  snapshot = [...shown.values()].flat().filter((suggestion) => {
    if (seen.has(suggestion.id)) return false;
    seen.add(suggestion.id);
    return true;
  });
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const signature = (suggestions: readonly Suggestion[]) =>
  suggestions
    .map((suggestion) => `${suggestion.id}=${suggestion.products.map(({ id }) => id).join(',')}`)
    .join('|');

/** Déclare les suggestions qu'un composant affiche, et les retire quand il disparaît. */
export function useReportSuggestions(suggestions: readonly Suggestion[]) {
  const id = useId();
  const latest = useRef(suggestions);
  latest.current = suggestions;
  const key = signature(suggestions);
  useEffect(() => {
    shown.set(id, latest.current);
    publish();
    return () => {
      shown.delete(id);
      publish();
    };
  }, [id, key]);
}

export function useDisplayedSuggestions(): readonly Suggestion[] {
  return useSyncExternalStore(subscribe, () => snapshot);
}
