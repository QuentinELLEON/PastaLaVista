import type { UiConfig } from '@pastalavista/shared';
import type { Context } from '../../context/types';

/** Les seules libertés du générateur : des aides qu'il peut AJOUTER à l'IHM des règles. */
interface FreeSetting {
  isOn: (config: UiConfig) => boolean;
  turnOn: (config: UiConfig) => UiConfig;
}

type Section = 'content' | 'presentation' | 'dialogue';

function setting<S extends Section, K extends keyof UiConfig[S]>(
  section: S,
  key: K,
  on: UiConfig[S][K],
): FreeSetting {
  return {
    isOn: (config) => config[section][key] === on,
    turnOn: (config) => ({ ...config, [section]: { ...config[section], [key]: on } }),
  };
}

export const FREE_SETTINGS = {
  largeTargets: setting('presentation', 'density', 'comfortable'),
  optionRows: setting('presentation', 'optionStyle', 'rows'),
  descriptions: setting('content', 'showDescriptions', true),
  nutrition: setting('content', 'showNutrition', true),
  payGuide: setting('content', 'showWherePayGuide', true),
  review: setting('dialogue', 'confirmEachStep', true),
};

export type SettingName = keyof typeof FREE_SETTINGS;
export const SETTING_NAMES = Object.keys(FREE_SETTINGS) as SettingName[];

/** Réglages que le client a déjà tranchés : le générateur n'y touche pas. */
export function lockedSettings(context: Context): ReadonlySet<SettingName> {
  // Refuser l'aide vaut pour toute la session
  if (context.helpAnswer === 'declined') return new Set(SETTING_NAMES);
  const { requested } = context;
  const locked: SettingName[] = [];
  if (requested.density !== undefined) locked.push('largeTargets');
  if (requested.showDescriptions !== undefined) locked.push('descriptions');
  if (requested.showNutrition !== undefined || context.nutritionControlsDismissed) {
    locked.push('nutrition');
  }
  if (requested.journey !== undefined) locked.push('payGuide', 'review');
  return new Set(locked);
}

export function withSettings(baseline: UiConfig, names: readonly SettingName[]): UiConfig {
  return names.reduce((config, name) => FREE_SETTINGS[name].turnOn(config), baseline);
}

export function addedSettings(baseline: UiConfig, config: UiConfig): SettingName[] {
  return SETTING_NAMES.filter(
    (name) => !FREE_SETTINGS[name].isOn(baseline) && FREE_SETTINGS[name].isOn(config),
  );
}
