import { useCallback, useMemo, useRef } from 'react';
import { deriveUserModel, type UserModelConfig, type UserObservations } from '../deriveUserModel';
import type { UserModel } from '../facets/types';

/**
 * Modèle utilisateur de la session : recalculé quand une observation change, gardé en mémoire
 * seulement. `reset` oublie tout (fin de session sur la borne).
 */
export function useUserModel(
  observations: UserObservations,
  config: UserModelConfig,
  now: () => number,
): { user: UserModel; reset: () => void } {
  const previous = useRef<UserModel | null>(null);
  const clock = useRef(now);
  clock.current = now;
  const {
    device,
    language,
    customerId,
    customerOrderCount,
    guidanceMode,
    guidanceScore,
    helpAnswer,
    paceAnswer,
    nutritionChoice,
    cleanActionDelays,
    dietaryFilters,
    affinity,
    proteinMode,
    inferredParty,
    cartParty,
    simulatedParty,
  } = observations;
  const user = useMemo(() => {
    const model = deriveUserModel(
      {
        device,
        language,
        customerId,
        customerOrderCount,
        guidanceMode,
        guidanceScore,
        helpAnswer,
        paceAnswer,
        nutritionChoice: nutritionChoice ?? null,
        cleanActionDelays,
        dietaryFilters,
        affinity,
        proteinMode,
        inferredParty,
        cartParty,
        simulatedParty,
      },
      config,
      previous.current,
      clock.current(),
    );
    previous.current = model;
    return model;
  }, [
    device,
    language,
    customerId,
    customerOrderCount,
    guidanceMode,
    guidanceScore,
    helpAnswer,
    paceAnswer,
    nutritionChoice,
    cleanActionDelays,
    dietaryFilters,
    affinity,
    proteinMode,
    inferredParty,
    cartParty,
    simulatedParty,
    config,
  ]);

  const reset = useCallback(() => {
    previous.current = null;
  }, []);
  return { user, reset };
}
