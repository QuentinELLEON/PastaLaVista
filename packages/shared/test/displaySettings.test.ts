import { describe, expect, it } from 'vitest';
import { displayRequestSchema } from '../src';

const valid = (settings: object, origin = 'explicit') =>
  displayRequestSchema.safeParse({ settings, origin }).success;

describe('demande de réglage d’écran', () => {
  it('accepte chaque réglage de la liste, seul ou combiné', () => {
    expect(valid({ highContrast: true })).toBe(true);
    expect(valid({ density: 'comfortable', language: 'ru' }, 'accepted')).toBe(true);
    expect(valid({ journey: 'guided', showDescriptions: false, showNutrition: true })).toBe(true);
    expect(valid({ textScale: 'large', theme: 'dark' })).toBe(true);
  });

  it.each([
    ['réglage inconnu', { textSize: 'large' }],
    ['réglage inconnu à côté d’un réglage valide', { highContrast: true, textColor: '#ff0000' }],
    ['taille de texte libre', { textScale: 24 }],
    ['thème hors liste', { theme: 'blue' }],
    ['densité inconnue', { density: 'huge' }],
    ['parcours non proposé à la demande', { journey: 'express' }],
    ['langue non traduite', { language: 'de' }],
    ['mauvais type', { highContrast: 'yes' }],
    ['aucun réglage', {}],
  ])('rejette : %s', (_, settings) => {
    expect(valid(settings)).toBe(false);
  });

  it('rejette une origine inconnue ou un champ en trop dans la demande', () => {
    expect(valid({ highContrast: true }, 'inferred')).toBe(false);
    expect(
      displayRequestSchema.safeParse({
        settings: { highContrast: true },
        origin: 'explicit',
        customerId: 'x',
      }).success,
    ).toBe(false);
  });
});
