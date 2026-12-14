import { LOCALES, type ChatSettingsDto, type DisplaySettings } from '@pastalavista/shared';
import { SETTING_PHRASES } from './setting-phrases';

export interface SettingDetection {
  /** Absent quand le message ne parle pas de l'affichage. */
  settings?: ChatSettingsDto;
  /** Le message privé des passages reconnus : « moins de contraste » n'est pas un budget. */
  remainder: string;
}

/**
 * Minuscules, apostrophes unifiées, sans accents (ni tréma russe), pour tolérer une saisie
 * approximative. La longueur est conservée : les positions valent aussi pour le message d'origine.
 */
function fold(text: string): string {
  // Par unité de code, et non par caractère : un émoji ne décale pas les positions
  return text
    .split('')
    .map((unit) => unit.normalize('NFD').charAt(0))
    .join('')
    .replaceAll('’', "'");
}

/**
 * Reconnaît les demandes d'affichage dans les trois langues. Quand un message contient à la fois
 * une demande et un besoin deviné, seule la demande est retenue.
 */
export function detectSettings(message: string): SettingDetection {
  const original = message.normalize('NFC').toLowerCase();
  let searched = fold(original);
  let remainder = original;
  const found: Record<'explicit' | 'inferred', DisplaySettings> = { explicit: {}, inferred: {} };

  for (const { settings, origin, phrases } of SETTING_PHRASES) {
    for (const phrase of LOCALES.flatMap((locale) => phrases[locale]).map(fold)) {
      const start = searched.indexOf(phrase);
      if (start < 0) continue;
      const end = start + phrase.length;
      const blank = ' '.repeat(phrase.length);
      searched = searched.slice(0, start) + blank + searched.slice(end);
      remainder = remainder.slice(0, start) + blank + remainder.slice(end);
      // Deux valeurs contraires dans un message : la première reconnue l'emporte
      found[origin] = { ...settings, ...found[origin] };
    }
  }

  for (const origin of ['explicit', 'inferred'] as const) {
    if (Object.keys(found[origin]).length > 0) {
      return { settings: { settings: found[origin], origin }, remainder };
    }
  }
  return { remainder };
}
