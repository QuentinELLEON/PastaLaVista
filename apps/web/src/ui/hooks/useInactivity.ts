import { useCallback, useEffect, useRef, useState } from 'react';

const MS_PER_SECOND = 1000;

interface Options {
  /** Durée sans interaction avant l'avertissement. */
  timeoutMs: number;
  /** Durée de l'avertissement avant la remise à zéro. */
  warningMs: number;
  enabled: boolean;
  onReset: () => void;
  now?: () => number;
}

/** Remise à zéro de la borne après inactivité, précédée d'un avertissement (écran public : ne rien laisser affiché). */
export function useInactivity({ timeoutMs, warningMs, enabled, onReset, now = Date.now }: Options) {
  // L'horloge est lue via une référence : une nouvelle fonction à chaque rendu ne doit pas relancer l'effet
  const nowRef = useRef(now);
  nowRef.current = now;
  const lastActivity = useRef<number | null>(null);
  // Fin de l'avertissement en cours : fixée à son apparition, elle ne bouge plus avant « Je suis là »
  const warningEnd = useRef<number | null>(null);
  const updateTimer = useRef<(() => void) | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const resetRef = useRef(onReset);
  resetRef.current = onReset;

  const stay = useCallback(() => {
    lastActivity.current = nowRef.current();
    warningEnd.current = null;
    updateTimer.current?.();
  }, []);

  useEffect(() => {
    if (!enabled) {
      lastActivity.current = null;
      warningEnd.current = null;
      setSecondsLeft(null);
      return;
    }
    // Un changement de profil ne fait pas repartir le délai depuis zéro et ne raccourcit pas
    // un avertissement déjà affiché.
    lastActivity.current ??= nowRef.current();
    let id: number | undefined;
    const elapsed = () => nowRef.current() - (lastActivity.current ?? nowRef.current());
    const tick = () => {
      window.clearTimeout(id);
      if (warningEnd.current === null) {
        const beforeWarning = timeoutMs - elapsed();
        if (beforeWarning > 0) {
          setSecondsLeft(null);
          id = window.setTimeout(tick, beforeWarning);
          return;
        }
        // L'avertissement dure toujours warningMs, même si le minuteur a pris du retard
        warningEnd.current = nowRef.current() + warningMs;
      }
      const beforeReset = warningEnd.current - nowRef.current();
      if (beforeReset <= 0) {
        updateTimer.current = null;
        warningEnd.current = null;
        setSecondsLeft(null);
        resetRef.current();
        return;
      }
      setSecondsLeft(Math.ceil(beforeReset / MS_PER_SECOND));
      id = window.setTimeout(tick, Math.min(beforeReset, MS_PER_SECOND));
    };
    const events = ['pointerdown', 'keydown', 'wheel'] as const;
    const onActivity = () => {
      // Pendant l'avertissement, seul le bouton « Je suis là » prolonge la session.
      if (warningEnd.current === null) stay();
    };
    events.forEach((name) => document.addEventListener(name, onActivity, true));
    updateTimer.current = tick;
    tick();
    return () => {
      updateTimer.current = null;
      events.forEach((name) => document.removeEventListener(name, onActivity, true));
      window.clearTimeout(id);
    };
  }, [enabled, timeoutMs, warningMs, stay]);

  return { secondsLeft, stay };
}
