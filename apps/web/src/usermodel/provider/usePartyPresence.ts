import { useCallback, useEffect, useRef, useState } from 'react';
import {
  disabledPresenceSensor,
  type Party,
  type PresenceSensor,
} from '../../sensing/presence/PresenceSensor';
import {
  INITIAL_PRESENCE,
  observePresence,
  settlePresence,
  type PresenceThresholds,
} from '../detectors/presence';

export function usePartyPresence(thresholds: PresenceThresholds, now: () => number) {
  const observed = useRef(INITIAL_PRESENCE);
  const [sensor, setSensor] = useState<PresenceSensor>(disabledPresenceSensor);
  const [inferred, setInferred] = useState<Party>('unknown');
  const [explicit, setExplicit] = useState<Exclude<Party, 'unknown'> | null>(null);

  useEffect(
    () =>
      sensor.subscribe((reading) => {
        observed.current = observePresence(observed.current, reading, now(), thresholds);
      }),
    [sensor, now, thresholds],
  );

  const applyAtBoundary = useCallback(() => {
    observed.current = settlePresence(observed.current, now(), thresholds);
    setInferred(observed.current.stable);
  }, [now, thresholds]);

  const reset = useCallback(() => {
    observed.current = INITIAL_PRESENCE;
    setInferred('unknown');
    setExplicit(null);
  }, []);

  return { inferred, explicit, setExplicit, setSensor, applyAtBoundary, reset };
}
