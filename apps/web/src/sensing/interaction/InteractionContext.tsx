import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';
import type { InteractionRecorder } from './interactionRecorder';
import { observeWithIntersection, type VisibilityObserver } from './visibility';

interface InteractionValue {
  recorder: InteractionRecorder;
  observeVisibility: VisibilityObserver;
}

const InteractionContext = createContext<InteractionValue | null>(null);

export function InteractionProvider({
  recorder,
  observeVisibility = observeWithIntersection,
  children,
}: {
  recorder: InteractionRecorder;
  observeVisibility?: VisibilityObserver;
  children: ReactNode;
}) {
  // Valeur stable : sinon chaque rendu détacherait les sections observées et fausserait les durées
  const value = useMemo(() => ({ recorder, observeVisibility }), [recorder, observeVisibility]);
  return <InteractionContext.Provider value={value}>{children}</InteractionContext.Provider>;
}

/** Journal de la session ; null quand rien n'observe (composant isolé, moteur désactivé). */
export function useInteractionRecorder(): InteractionRecorder | null {
  return useContext(InteractionContext)?.recorder ?? null;
}

/**
 * Référence à poser sur une section pour cumuler son temps à l'écran.
 * Changer d'identifiant ou retirer l'élément termine le passage en cours.
 */
export function useSectionSensing(sectionId: string): (element: Element | null) => void {
  const interaction = useContext(InteractionContext);
  const stop = useRef<(() => void) | null>(null);
  return useCallback(
    (element: Element | null) => {
      stop.current?.();
      stop.current = null;
      if (!element || !interaction) return;
      const { recorder, observeVisibility } = interaction;
      const unobserve = observeVisibility(element, (visible) =>
        recorder.sectionVisible(sectionId, visible),
      );
      stop.current = () => {
        unobserve();
        recorder.sectionVisible(sectionId, false);
      };
    },
    [interaction, sectionId],
  );
}
