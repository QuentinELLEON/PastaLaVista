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
    nutritionChoice,
  } = observations;
  const { regularMinOrders, guidanceEnterScore } = config;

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
        nutritionChoice: nutritionChoice ?? null,
      },
      { regularMinOrders, guidanceEnterScore },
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
    nutritionChoice,
    regularMinOrders,
    guidanceEnterScore,
  ]);

  const reset = useCallback(() => {
    previous.current = null;
  }, []);
  return { user, reset };
}
