import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ComposeStep } from '../../../domain/cart/plate';
import { useSession } from '../../../state/SessionProvider';
import { TOPIC_TARGETS, type HelpTopic } from './helpTopics';

interface Origin {
  path: string;
  state: unknown;
  plateStep: ComposeStep;
}

export interface Tutorial {
  topic: HelpTopic;
  origin: Origin;
}

interface HelpTutorialValue {
  tutorial: Tutorial | null;
  start: (topic: HelpTopic) => void;
  /** Revient à l'écran et à l'étape quittés ; le panier et l'assiette ne sont jamais touchés. */
  returnToOrder: () => void;
}

const HelpTutorialContext = createContext<HelpTutorialValue | null>(null);

/** Tutoriel en cours : il vit au-dessus des routes, car la réponse est montrée sur un autre écran. */
export function HelpTutorialProvider({ children }: { children: ReactNode }) {
  const { state, dispatch } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [tutorial, setTutorial] = useState<Tutorial | null>(null);
  const arrived = useRef(false);

  const start = useCallback(
    (topic: HelpTopic) => {
      const target = TOPIC_TARGETS[topic];
      arrived.current = false;
      // Enchaîner deux questions ne change pas le point de retour
      setTutorial((current) => ({
        topic,
        origin: current?.origin ?? {
          path: location.pathname,
          state: location.state,
          plateStep: state.plateStep,
        },
      }));
      if (target.plateStep) dispatch({ type: 'setPlateStep', step: target.plateStep });
      if (location.pathname !== target.path) navigate(target.path);
    },
    [location, state.plateStep, dispatch, navigate],
  );

  const returnToOrder = useCallback(() => {
    if (!tutorial) return;
    const { origin } = tutorial;
    setTutorial(null);
    dispatch({ type: 'setPlateStep', step: origin.plateStep });
    if (origin.path !== location.pathname) navigate(origin.path, { state: origin.state });
  }, [tutorial, location.pathname, dispatch, navigate]);

  // Le client qui quitte de lui-même l'écran montré met fin au tutoriel
  useEffect(() => {
    if (!tutorial) return;
    if (location.pathname === TOPIC_TARGETS[tutorial.topic].path) arrived.current = true;
    else if (arrived.current) setTutorial(null);
  }, [tutorial, location.pathname]);

  const value = useMemo(
    () => ({ tutorial, start, returnToOrder }),
    [tutorial, start, returnToOrder],
  );
  return <HelpTutorialContext.Provider value={value}>{children}</HelpTutorialContext.Provider>;
}

export function useHelpTutorial(): HelpTutorialValue {
  const value = useContext(HelpTutorialContext);
  if (!value) throw new Error('useHelpTutorial doit être utilisé dans un HelpTutorialProvider');
  return value;
}
