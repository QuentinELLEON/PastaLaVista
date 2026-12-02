import { useEffect, useRef } from 'react';

/**
 * Remet la zone défilante en haut quand `key` change sans que l'écran soit remonté : le contenu
 * ajouté en tête (la salutation d'un habitué) resterait sinon hors de vue.
 */
export function useScrollTopOnChange<T extends HTMLElement>(key: string | undefined) {
  const ref = useRef<T>(null);
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    if (ref.current) ref.current.scrollTop = 0;
  }, [key]);
  return ref;
}
