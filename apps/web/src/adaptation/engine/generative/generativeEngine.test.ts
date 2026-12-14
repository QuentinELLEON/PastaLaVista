import { describe, expect, it } from 'vitest';
import type { UiConfig } from '@pastalavista/shared';
import { makeContext } from '../../../../test/factories';
import { StaticRulesEngine } from '../engine';
import { addedSettings } from './freeSettings';
import { GenerativeUiEngine } from './generativeEngine';
import type { UiSearch } from './search';

const rules = new StaticRulesEngine();
const generative = new GenerativeUiEngine(rules);
const added = (context = makeContext(), previous?: UiConfig) =>
  addedSettings(rules.decide(context), generative.decide(context, previous));

describe('génération d’IHM (N2)', () => {
  it('ne change rien à l’IHM des règles sans difficulté', () => {
    expect(added({ ...makeContext(), appliedScore: 0.2 })).toEqual([]);
  });

  it('ajoute d’autant plus d’aides que la difficulté est probable', () => {
    const moderate = added({ ...makeContext(), appliedScore: 0.6 });
    const strong = added({ ...makeContext(), appliedScore: 0.95 });
    expect(moderate).toEqual(['largeTargets', 'optionRows', 'payGuide', 'review']);
    expect(strong).toEqual([...moderate.slice(0, 2), 'descriptions', ...moderate.slice(2)]);
  });

  it('ne suit que le score appliqué à la frontière d’étape', () => {
    expect(added({ ...makeContext(), guidanceScore: 0.95 })).toEqual([]);
  });

  it('respecte le refus d’aide et les réglages demandés par le client', () => {
    const difficult = { appliedScore: 0.95 };
    expect(added({ ...makeContext({ helpAnswer: 'declined' }), ...difficult })).toEqual([]);
    const asked = makeContext({
      requested: { density: 'standard', showDescriptions: false, journey: 'guided' },
    });
    expect(added({ ...asked, ...difficult })).toEqual(['optionRows']);
  });

  const proposals: [string, (config: UiConfig) => unknown][] = [
    ['rien', () => undefined],
    ['un champ inconnu', (c) => ({ ...c, script: 'alert(1)' })],
    ['un composant inexistant', (c) => ({ ...c, presentation: { ...c.presentation, x: 'y' } })],
    ['le paiement sur smartphone', (c) => ({ ...c, layout: 'smartphone' })],
    ['un parcours sans accord', (c) => ({ ...c, dialogue: { ...c.dialogue, journey: 'express' } })],
    [
      'un paiement imposé',
      (c) => ({ ...c, dialogue: { ...c.dialogue, defaultPayment: 'saved-card' } }),
    ],
    ['une offre', (c) => ({ ...c, content: { ...c.content, groupOffer: 'duo' } })],
  ];

  it.each(proposals)('rejette %s et garde l’IHM des règles', (_label, corrupt) => {
    const hostile: UiSearch = (baseline) => corrupt(baseline);
    const context = makeContext();
    const result = new GenerativeUiEngine(rules, hostile).explain(context);
    expect(result.config).toEqual(rules.decide(context));
    expect(result.generation?.rejected).toBeTruthy();
  });

  it('refuse de réduire les cibles ou de retirer une aide acceptée', () => {
    const context = makeContext({ helpAnswer: 'accepted', guidanceMode: 'guided' });
    const shrink: UiSearch = (c) => ({
      ...c,
      presentation: { ...c.presentation, density: 'standard' },
      content: { ...c.content, showDescriptions: false },
    });
    const config = rules.decide(context);
    expect(config.presentation.density).toBe('comfortable');
    expect(new GenerativeUiEngine(rules, shrink).decide(context)).toEqual(config);
  });

  it('refuse d’ajouter une aide refusée par le client', () => {
    const pushy: UiSearch = (c) => ({
      ...c,
      content: { ...c.content, showWherePayGuide: true },
    });
    const context = makeContext({ helpAnswer: 'declined' });
    const result = new GenerativeUiEngine(rules, pushy).explain(context);
    expect(result.generation?.rejected).toContain('payGuide');
    expect(result.config).toEqual(rules.decide(context));
  });

  it('revient aux règles si le générateur échoue', () => {
    const broken: UiSearch = () => {
      throw new Error('panne');
    };
    const context = makeContext();
    const result = new GenerativeUiEngine(rules, broken).explain(context);
    expect(result.config).toEqual(rules.decide(context));
    expect(result.generation?.rejected).toContain('panne');
  });
});
