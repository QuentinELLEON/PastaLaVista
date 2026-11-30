import { useEffect, useRef } from 'react';
import { useInteractionRecorder } from '../../sensing/interaction/InteractionContext';
import { useSession } from '../../state/SessionProvider';
import { selectionChanges, type SeenChoices } from './selectionChanges';

/** Note les ajouts, retraits et retours sur un choix, sans que les écrans aient à s'en soucier. */
export function SelectionSensing() {
  const { state } = useSession();
  const recorder = useInteractionRecorder();
  const previous = useRef(state);
  const seen = useRef<SeenChoices>(new Set());

  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before === state || !recorder) return;
    for (const change of selectionChanges(before, state, seen.current)) {
      if (change.kind === 'added') recorder.itemAdded(change.itemId);
      else if (change.kind === 'removed') recorder.itemRemoved(change.itemId);
      else recorder.back('revisit');
    }
  }, [state, recorder]);

  return null;
}
