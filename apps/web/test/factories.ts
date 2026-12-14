import type { Context } from '../src/adaptation/context/types';
import type { ActionDelay } from '../src/usermodel/detectors/actionTiming';
import { EMPTY_SIGNALS } from '../src/adaptation/context/types';
import { THRESHOLDS } from '../src/adaptation/rules/thresholds.config';
import { deriveUserModel, type UserObservations } from '../src/usermodel/deriveUserModel';

/** `observations` complète ce que le modèle utilisateur voit (affinité, choix kcal...). */
export function makeContext(
  overrides: Partial<Omit<Context, 'user'>> = {},
  observations: Partial<UserObservations> = {},
): Context {
  const observed: Omit<Context, 'user'> = {
    device: 'kiosk',
    language: 'fr',
    customerId: null,
    customerOrderCount: 0,
    signals: EMPTY_SIGNALS,
    guidanceScore: 0,
    guidanceMode: 'standard',
    helpAnswer: 'none',
    helpRequested: false,
    highContrast: false,
    requested: {},
    handoverReceived: false,
    draftProblem: 'none',
    nutritionControlsDismissed: false,
    dietaryFiltersUsed: false,
    glutenFreeChosen: false,
    ...overrides,
  };
  const config = {
    regularMinOrders: THRESHOLDS.regularMinOrders,
    guidanceEnterScore: THRESHOLDS.guidance.enterScore,
    pace: THRESHOLDS.pace,
  };
  return { ...observed, user: deriveUserModel({ ...observed, ...observations }, config, null, 0) };
}

/** Contextes types des personas. */
export const jeremyContext = (
  overrides: Partial<Context> = {},
  observations: Partial<UserObservations> = {},
) => makeContext({ customerId: 'cust-jeremy', customerOrderCount: 5, ...overrides }, observations);

export const alexeiContext = (overrides: Partial<Context> = {}) =>
  makeContext({
    language: 'ru',
    guidanceScore: 0.6,
    guidanceMode: 'guided',
    helpAnswer: 'accepted',
    ...overrides,
  });

export function slowDelays(count: number, referenceMs = 10_000, ratio = 3): ActionDelay[] {
  return Array.from({ length: count }, () => ({ delayMs: referenceMs * ratio, referenceMs }));
}
