import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react';
import type { ProductDto } from '@pastalavista/shared';
import { useInteractionRecorder } from '../../sensing/interaction/InteractionContext';
import { useCatalogState } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { contradictsAffinity, detectAffinity } from '../../usermodel/detectors/affinity';

const Observations = createContext<{
  choose: (product: ProductDto) => void;
  apply: () => void;
} | null>(null);

export function AffinityObservationProvider({ children }: { children: ReactNode }) {
  const recorder = useInteractionRecorder();
  const { catalog } = useCatalogState();
  const { state, dispatch } = useSession();
  const choice = useRef<string | null>(null);

  useEffect(
    () =>
      recorder?.subscribe((events) => {
        if (events.length === 0) choice.current = null;
      }),
    [recorder],
  );

  const choose = useCallback(
    (product: ProductDto) => {
      if (!catalog || state.affinityDismissed) return;
      if (state.affinity && contradictsAffinity(state.affinity, product, catalog.byId)) {
        choice.current = null;
        dispatch({ type: 'dismissAffinity' });
      } else {
        choice.current = product.id;
      }
    },
    [catalog, dispatch, state.affinity, state.affinityDismissed],
  );

  const apply = useCallback(() => {
    if (!catalog || !recorder || !choice.current || state.affinityDismissed) return;
    const affinity = detectAffinity(
      catalog.byId.get(choice.current),
      (section) => recorder.sectionDuration(section),
      catalog.byId,
    );
    if (affinity) dispatch({ type: 'setAffinity', affinity });
  }, [catalog, dispatch, recorder, state.affinityDismissed]);

  return <Observations.Provider value={{ choose, apply }}>{children}</Observations.Provider>;
}

export function useAffinityChoice() {
  return useContext(Observations)?.choose;
}

export function useAffinityStepBoundary(step: string) {
  const apply = useContext(Observations)?.apply;
  useEffect(() => {
    apply?.();
  }, [step, apply]);
}
