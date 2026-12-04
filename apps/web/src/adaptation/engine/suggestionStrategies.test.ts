import { describe, expect, it } from 'vitest';
import { alexeiContext, jeremyContext, makeContext } from '../../../test/factories';
import type { ProductAffinity } from '../../shared/affinities';
import { STRATEGY_FLAGS } from '../rules/suggestions.data';
import { RULES } from '../rules/rules.data';
import { StaticRulesEngine } from './engine';

const engine = new StaticRulesEngine();
const affinity = (tendency: ProductAffinity['tendency'], protein: boolean): ProductAffinity => ({
  targetId: 'comp-proteinee',
  categoryId: 'cat-populaires',
  tendency,
  protein,
});

/** Stratégies de suggestion activées par le modèle utilisateur (L35). */
function strategies(context: ReturnType<typeof makeContext>): string[] {
  const { content } = engine.decide(context);
  return (Object.keys(STRATEGY_FLAGS) as (keyof typeof STRATEGY_FLAGS)[]).filter(
    (id) => content[STRATEGY_FLAGS[id]],
  );
}

describe('une stratégie de suggestion par facette du modèle utilisateur (L35)', () => {
  it('session anonyme francophone : IHM standard seulement', () => {
    expect(strategies(makeContext())).toEqual([]);
  });

  it('Jérémy, habitué reconnu : stratégie « habitué »', () => {
    expect(strategies(jeremyContext())).toEqual(['regular']);
  });

  it('Alexei, guidé en russe : stratégie « guidé »', () => {
    expect(strategies(alexeiContext())).toEqual(['guided']);
  });

  it('autre langue sans aide acceptée : déjà guidé', () => {
    expect(strategies(makeContext({ language: 'en' }))).toEqual(['guided']);
  });

  it('accompagné : stratégie « groupe »', () => {
    expect(strategies(makeContext({}, { simulatedParty: 'accompanied' }))).toContain('group');
  });

  it('affinité protéinée : stratégies « protéines » et « tendance »', () => {
    const context = makeContext({}, { affinity: affinity('meat', true) });
    expect(strategies(context)).toEqual(['protein', 'tendency']);
  });

  it('commandes nutrition masquées : plus de stratégie « protéines »', () => {
    const context = makeContext(
      { nutritionControlsDismissed: true },
      { affinity: affinity('meat', true) },
    );
    expect(strategies(context)).toEqual(['tendency']);
  });

  it('aucune règle n’active la stratégie « pressé » : elle est réservée au parcours pressé (#23)', () => {
    for (const rule of RULES) expect(rule.patch.content?.suggestHurried).toBeUndefined();
  });

  it('l’aperçu « avant » (sans règles utilisateur) reste sur l’IHM standard', () => {
    const standard = new StaticRulesEngine(RULES.filter((rule) => rule.axis !== 'user'));
    const { content } = standard.decide(jeremyContext({ language: 'ru' }));
    for (const flag of Object.values(STRATEGY_FLAGS)) expect(content[flag]).toBe(false);
  });
});
