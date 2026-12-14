import { DEFAULT_LOCALE, type UiConfig } from '@pastalavista/shared';
import type { Context } from '../../context/types';
import { UI_COST } from '../../rules/ai.config';
import {
  FREE_SETTINGS,
  SETTING_NAMES,
  lockedSettings,
  withSettings,
  type SettingName,
} from './freeSettings';

/** Proposition d'IHM : non typée, car elle n'est crue qu'après validation. */
export type UiSearch = (baseline: UiConfig, context: Context, previous?: UiConfig) => unknown;

/** Besoin de chaque aide, dans [0, 1], d'après le profil appliqué à la frontière d'étape. */
export function settingNeeds(context: Context): Record<SettingName, number> {
  const { needFloor, foreignLanguageNeed } = UI_COST;
  const difficulty = Math.max(0, (context.appliedScore ?? 0) - needFloor) / (1 - needFloor);
  const foreign = context.language === DEFAULT_LOCALE ? 0 : foreignLanguageNeed;
  return {
    largeTargets: difficulty,
    optionRows: difficulty,
    payGuide: difficulty,
    review: difficulty,
    descriptions: Math.max(difficulty, foreign),
    nutrition: context.user.nutrition.value === 'hidden' ? 0 : 1,
  };
}

/**
 * N2 : l'IHM de moindre coût parmi celles qu'on peut construire sur la base des règles. Le coût
 * s'additionne réglage par réglage : les choisir un à un donne donc le minimum global.
 */
export const searchBestUi: UiSearch = (baseline, context, previous) => {
  const needs = settingNeeds(context);
  const locked = lockedSettings(context);
  const chosen = SETTING_NAMES.filter((name) => {
    const { isOn } = FREE_SETTINGS[name];
    if (locked.has(name) || isOn(baseline)) return false;
    const changed = (on: boolean) =>
      previous && isOn(previous) !== on ? UI_COST.instabilitySeconds : 0;
    const withIt = UI_COST.settingSeconds[name] + changed(true);
    const without = needs[name] * UI_COST.unmetNeedSeconds + changed(false);
    return withIt < without;
  });
  return withSettings(baseline, chosen);
};
