import { describe, expect, it } from 'vitest';
import { LOCALES } from '@pastalavista/shared';
import { DICTIONARIES, translate } from './index';
import { fr } from './fr';

describe('i18n', () => {
  it('les trois langues ont exactement les mêmes clés', () => {
    const keys = Object.keys(fr).sort();
    for (const locale of LOCALES) {
      expect(Object.keys(DICTIONARIES[locale]).sort()).toEqual(keys);
    }
  });

  it('aucune traduction vide', () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(DICTIONARIES[locale])) {
        expect(value.trim(), `${locale}:${key}`).not.toBe('');
      }
    }
  });

  it('les marqueurs {…} sont les mêmes dans toutes les langues', () => {
    const markers = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, value] of Object.entries(fr)) {
      for (const locale of LOCALES) {
        expect(markers(DICTIONARIES[locale][key as keyof typeof fr]), `${locale}:${key}`).toEqual(
          markers(value),
        );
      }
    }
  });

  it('« terminer » (en cours) et « commander à nouveau » (passé) gardent des mots distincts', () => {
    const inProgress = [
      'home.retrieve',
      'retrieve.title',
      'pay.retrievedBanner',
      'inProgress.finish',
    ] as const;
    const past = ['favorites.reorder', 'favorites.history'] as const;
    const pastWords = {
      fr: /à nouveau|déjà commandé/i,
      en: /again|already ordered/i,
      ru: /снова|уже заказ/i,
    };
    const inProgressWords = { fr: /terminer|en cours/i, en: /finish|in progress/i, ru: /заверш/i };
    for (const locale of LOCALES) {
      for (const key of inProgress) {
        expect(translate(locale, key), `${locale}:${key}`).toMatch(inProgressWords[locale]);
        expect(translate(locale, key), `${locale}:${key}`).not.toMatch(pastWords[locale]);
      }
      for (const key of past) {
        expect(translate(locale, key), `${locale}:${key}`).toMatch(pastWords[locale]);
        expect(translate(locale, key), `${locale}:${key}`).not.toMatch(inProgressWords[locale]);
      }
    }
    expect(Object.values(DICTIONARIES.fr).join(' ')).not.toMatch(
      /retrouver ma commande|\brecommander\b/i,
    );
  });

  it('interpole les paramètres', () => {
    expect(translate('fr', 'home.hello', { name: 'Jérémy' })).toBe('Bonjour Jérémy');
    expect(translate('ru', 'compose.stepOf', { current: 2, total: 5 })).toBe('Шаг 2 из 5');
  });

  it('les écrans d’Alexovitch sont en russe (cyrillique)', () => {
    expect(translate('ru', 'help.title')).toMatch(/[А-Яа-я]/);
    expect(translate('ru', 'pay.where1')).toMatch(/[А-Яа-я]/);
  });
});
