import type {
  ChatSettingsDto,
  DisplayRequest,
  DisplaySettingName,
  DisplaySettings,
} from '@pastalavista/shared';
import type { SessionState } from '../../domain/session/session';
import type { DictionaryKey } from '../../i18n';

/** Réglages d'une réponse de l'assistant et ce que le client en a fait. */
export interface Adjustment {
  settings: DisplaySettings;
  status: 'proposed' | 'applied' | 'cancelled' | 'refused';
}

const namesOf = (settings: DisplaySettings) => Object.keys(settings) as DisplaySettingName[];

export function settingLabelKeys(settings: DisplaySettings): DictionaryKey[] {
  return namesOf(settings).map(
    (name) => `chat.setting.${name}.${String(settings[name])}` as DictionaryKey,
  );
}

/**
 * Ce qui changerait vraiment : on écarte les valeurs déjà en vigueur et, pour un besoin deviné,
 * les réglages refusés pendant la session. `null` quand il ne reste rien.
 */
export function pendingAdjustment(
  { settings, origin }: ChatSettingsDto,
  { display, language }: SessionState,
): Adjustment | null {
  const pending = namesOf(settings).filter((name) => {
    if (origin === 'inferred' && display.refused.includes(name)) return false;
    const current = name === 'language' ? language : display.requested[name]?.value;
    return current !== settings[name];
  });
  if (pending.length === 0) return null;
  return {
    settings: Object.fromEntries(pending.map((name) => [name, settings[name]])),
    status: origin === 'explicit' ? 'applied' : 'proposed',
  };
}

/**
 * Accepter une proposition vaut « deviné puis accepté », sauf s'il remplace un choix explicite :
 * le client vient alors lui-même de changer d'avis.
 */
export function acceptedRequest(settings: DisplaySettings, state: SessionState): DisplayRequest {
  const replacesChoice = namesOf(settings).some(
    (name) => state.display.requested[name]?.origin === 'explicit',
  );
  return { settings, origin: replacesChoice ? 'explicit' : 'accepted' };
}

/** « Annuler » n'a de sens que tant qu'aucun autre choix n'a remplacé ces valeurs. */
export function isStillApplied(settings: DisplaySettings, { display }: SessionState): boolean {
  return namesOf(settings).every((name) => display.requested[name]?.value === settings[name]);
}

export { namesOf as settingNames };
