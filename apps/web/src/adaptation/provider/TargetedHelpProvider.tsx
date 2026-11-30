import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import type { InteractionRecorder } from '../../sensing/interaction/interactionRecorder';
import { detectDifficulty } from '../../usermodel/detectors/difficulty';
import {
  INITIAL_TARGETED_HELP,
  targetedHelpReducer,
  type ActiveHelp,
} from '../context/targetedHelp';
import { THRESHOLDS } from '../rules/thresholds.config';

interface TargetedHelpValue {
  help: ActiveHelp | null;
  /** Referme le conseil : il ne reviendra pas pendant la session. */
  close: () => void;
}

const TargetedHelpContext = createContext<TargetedHelpValue>({
  help: null,
  close: () => undefined,
});

interface Props {
  recorder: InteractionRecorder;
  /** Une autre aide est à l'écran, ou le client a refusé l'aide : aucun conseil. */
  blocked: boolean;
  children: ReactNode;
}

/**
 * Aide ciblée de la session. Placée au-dessus des écrans pour retenir les conseils refermés.
 * Elle lit le journal d'interactions sans jamais toucher au score de guidage ni au profil.
 */
export function TargetedHelpProvider({ recorder, blocked, children }: Props) {
  const [state, dispatch] = useReducer(targetedHelpReducer, INITIAL_TARGETED_HELP);
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;

  useEffect(() => {
    const unsubscribe = recorder.subscribe(() => {
      const events = recorder.events();
      const last = events.at(-1);
      if (!last) dispatch({ type: 'sessionEnded' });
      else if (last.type === 'screenDwell') dispatch({ type: 'withdrawn' });
      else if (!blockedRef.current) {
        const difficulty = detectDifficulty(events, THRESHOLDS.difficulties);
        if (difficulty) dispatch({ type: 'detected', difficulty });
      }
    });
    return () => void unsubscribe();
  }, [recorder]);

  useEffect(() => {
    if (blocked) dispatch({ type: 'withdrawn' });
  }, [blocked]);

  const close = useCallback(() => dispatch({ type: 'closed' }), []);
  const help = blocked ? null : state.current;
  const value = useMemo(() => ({ help, close }), [help, close]);
  return <TargetedHelpContext.Provider value={value}>{children}</TargetedHelpContext.Provider>;
}

/** Conseil à afficher ; aucun quand le moteur d'adaptation est désactivé. */
export function useTargetedHelp(): TargetedHelpValue {
  return useContext(TargetedHelpContext);
}
