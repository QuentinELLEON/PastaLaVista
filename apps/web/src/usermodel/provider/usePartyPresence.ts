import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  disabledPresenceSensor,
  type Party,
  type PresenceSensor,
} from '../../sensing/presence/PresenceSensor';
import type { CameraStatus } from '../../sensing/presence/WebcamPresenceSensor';
import { detectPartyFromCart, type CartPartyThresholds } from '../detectors/cartParty';
import {
  INITIAL_PRESENCE,
  observePresence,
  settlePresence,
  type PresenceThresholds,
} from '../detectors/presence';

/** Groupe déduit du panier et nombre de plats qui l'expliquent. */
export interface CartParty {
  party: Party;
  dishes: number;
}
const NO_CART_PARTY: CartParty = { party: 'unknown', dishes: 0 };

export type CameraSensorFactory = (onStatus: (status: CameraStatus) => void) => PresenceSensor;

/** Comptage de personnes par webcam : facultatif, coupé par défaut et en fin de session. */
export interface CameraControls {
  status: 'off' | CameraStatus;
  start: () => void;
  stop: () => void;
}

export function usePartyPresence(
  thresholds: PresenceThresholds,
  cartThresholds: CartPartyThresholds,
  now: () => number,
  createCamera: CameraSensorFactory,
) {
  const observed = useRef(INITIAL_PRESENCE);
  const [sensor, setSensor] = useState<PresenceSensor>(disabledPresenceSensor);
  // La caméra n'existe qu'après activation par le client ; elle prime alors sur l'autre capteur
  const [camera, setCamera] = useState<PresenceSensor | null>(null);
  const [cameraStatus, setCameraStatus] = useState<'off' | CameraStatus>('off');
  const activeSensor = camera ?? sensor;
  const [inferred, setInferred] = useState<Party>('unknown');
  // Le panier est une donnée sûre, sans bruit : il est lu à chaque changement, sans délai
  const [fromCart, setFromCart] = useState<CartParty>(NO_CART_PARTY);
  // Démonstration seulement (comparaisons du panneau de développement)
  const [simulated, setSimulated] = useState<Exclude<Party, 'unknown'> | null>(null);

  useEffect(
    () =>
      activeSensor.subscribe((reading) => {
        observed.current = observePresence(observed.current, reading, now(), thresholds);
      }),
    [activeSensor, now, thresholds],
  );

  const applyAtBoundary = useCallback(() => {
    observed.current = settlePresence(observed.current, now(), thresholds);
    setInferred(observed.current.stable);
  }, [now, thresholds]);

  const observeCartDishes = useCallback(
    (dishes: number) =>
      setFromCart((previous) => {
        const party = detectPartyFromCart(dishes, previous.party, cartThresholds);
        return party === previous.party && dishes === previous.dishes
          ? previous
          : { party, dishes };
      }),
    [cartThresholds],
  );

  /** Oublie ce que le capteur a vu : la déduction disparaît avec lui. */
  const forgetObservations = useCallback(() => {
    observed.current = INITIAL_PRESENCE;
    setInferred('unknown');
  }, []);

  const startCamera = useCallback(() => {
    forgetObservations();
    setCamera(createCamera(setCameraStatus));
  }, [createCamera, forgetObservations]);

  const stopCamera = useCallback(() => {
    setCamera(null);
    setCameraStatus('off');
    forgetObservations();
  }, [forgetObservations]);

  const reset = useCallback(() => {
    stopCamera();
    setFromCart(NO_CART_PARTY);
    setSimulated(null);
  }, [stopCamera]);

  const controls = useMemo<CameraControls>(
    () => ({ status: cameraStatus, start: startCamera, stop: stopCamera }),
    [cameraStatus, startCamera, stopCamera],
  );

  return {
    inferred,
    fromCart,
    observeCartDishes,
    simulated,
    setSimulated,
    setSensor,
    applyAtBoundary,
    reset,
    camera: controls,
  };
}
