export interface KlmScreen {
  choices: number;
  confirmations: number;
  readingMs: number;
}

export type KlmScreens = Readonly<Record<string, KlmScreen>> & { default: KlmScreen };

const MENTAL_PREPARATION_MS = 1350;
const POINTING_MS = 1100;
const BUTTON_PRESS_OR_RELEASE_MS = 100;
const CLICK_MS = 2 * BUTTON_PRESS_OR_RELEASE_MS;

export const CONFIRMATION_MS = POINTING_MS + CLICK_MS;
export const CHOICE_MS = MENTAL_PREPARATION_MS + CONFIRMATION_MS;

export function klmExpertTimeMs(screen: KlmScreen): number {
  return screen.choices * CHOICE_MS + screen.confirmations * CONFIRMATION_MS;
}

/** Ramène le temps d'un écran à l'unité du signal mesuré, l'intervalle avant un appui. */
export function actionReferenceMs(screenId: string, screens: KlmScreens): number {
  const family = screenId.split(':', 1)[0] ?? 'default';
  const screen = screens[screenId] ?? screens[family] ?? screens.default;
  return (klmExpertTimeMs(screen) + screen.readingMs) / (screen.choices + screen.confirmations);
}
