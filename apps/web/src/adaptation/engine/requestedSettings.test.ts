import { describe, expect, it } from 'vitest';
import type { DisplaySettings, UiConfig } from '@pastalavista/shared';
import { alexeiContext, makeContext } from '../../../test/factories';
import type { Context } from '../context/types';
import { StaticRulesEngine } from './engine';

const engine = new StaticRulesEngine();
const DEVICES = ['kiosk', 'smartphone'] as const;

/** Ce qu'AdaptiveRoot fait d'une demande : contraste, kcal et langue sont aussi des faits. */
function withRequest(context: Context, requested: DisplaySettings): Context {
  return makeContext(
    {
      ...context,
      requested,
      highContrast: requested.highContrast ?? context.highContrast,
      language: requested.language ?? context.language,
    },
    { nutritionChoice: requested.showNutrition ?? null },
  );
}

const CASES: [DisplaySettings, (config: UiConfig) => unknown, unknown][] = [
  [{ highContrast: true }, (config) => config.presentation.highContrast, true],
  [{ density: 'comfortable' }, (config) => config.presentation.density, 'comfortable'],
  [{ journey: 'guided' }, (config) => config.dialogue.journey, 'guided'],
  [{ journey: 'guided' }, (config) => config.dialogue.confirmEachStep, true],
  [{ showDescriptions: true }, (config) => config.content.showDescriptions, true],
  [{ showNutrition: true }, (config) => config.content.showNutrition, true],
  [{ language: 'ru' }, (config) => config.language, 'ru'],
  [{ textScale: 'large' }, (config) => config.presentation.textScale, 'large'],
  [{ theme: 'dark' }, (config) => config.presentation.theme, 'dark'],
];

describe.each(DEVICES)('réglage demandé sur %s', (device) => {
  const standard = makeContext({ device });

  it.each(CASES)('%o s’applique, et sa levée rend l’IHM d’avant', (requested, read, value) => {
    const before = engine.decide(standard);
    expect(read(before)).not.toEqual(value);
    expect(read(engine.decide(withRequest(standard, requested)))).toEqual(value);
    expect(engine.decide(withRequest(standard, {}))).toEqual(before);
  });

  it('prime sur ce que le mode guidé a décidé', () => {
    const guided = alexeiContext({ device });
    const config = engine.decide(
      withRequest(guided, { density: 'standard', showDescriptions: false, showNutrition: false }),
    );
    expect(config.presentation.density).toBe('standard');
    expect(config.content.showDescriptions).toBe(false);
    expect(config.content.showNutrition).toBe(false);
  });
});

describe('parcours demandé', () => {
  it('prime sur le parcours pressé et n’en propose plus', () => {
    const context = makeContext({ requested: { journey: 'guided' } });
    for (const pace of ['offered', 'hurried'] as const) {
      const config = engine.decide({
        ...context,
        user: { ...context.user, pace: { ...context.user.pace, value: pace } },
      });
      expect(config.dialogue).toMatchObject({ journey: 'guided', paceOffer: false });
    }
  });
});
