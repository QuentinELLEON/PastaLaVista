import { describe, expect, it } from 'vitest';
import type { Condition, FactName } from '@pastalavista/shared';
import { alexeiContext, jeremyContext, makeContext } from '../../../test/factories';
import type { ProductAffinity } from '../../shared/affinities';
import { deriveUserModel } from '../../usermodel/deriveUserModel';
import { THRESHOLDS } from '../rules/thresholds.config';
import { RULES } from '../rules/rules.data';
import { StaticRulesEngine } from './engine';

const engine = new StaticRulesEngine();
const proteinAffinity: ProductAffinity = {
  targetId: 'comp-proteinee',
  categoryId: 'cat-populaires',
  tendency: 'meat',
  protein: true,
};

function factsRead(condition: Condition): FactName[] {
  if ('all' in condition) return condition.all.flatMap(factsRead);
  if ('any' in condition) return condition.any.flatMap(factsRead);
  if ('not' in condition) return factsRead(condition.not);
  return [condition.fact];
}

describe('commandes nutrition et filtres selon le profil (L32)', () => {
  it('session anonyme francophone sans signal : aucune commande en tête', () => {
    const { content } = engine.decide(makeContext());
    expect(content.nutritionControls).toBe(false);
    expect(content.dietaryControls).toBe(false);
  });

  it('affinité protéines déduite : interrupteur et mode protéines, sans kcal imposées', () => {
    const { content } = engine.decide(jeremyContext({}, { affinity: proteinAffinity }));
    expect(content.nutritionControls).toBe(true);
    expect(content.showNutrition).toBe(false);
  });

  it('une affinité sans protéines ne suffit pas', () => {
    const veggie = { ...proteinAffinity, tendency: 'vegetarian' as const, protein: false };
    expect(engine.decide(makeContext({}, { affinity: veggie })).content.nutritionControls).toBe(
      false,
    );
  });

  it('client guidé dans une autre langue : la présentation du concept annonce les kcal', () => {
    const context = makeContext({ language: 'ru', guidanceMode: 'guided' });
    expect(engine.explain(context).firedRuleIds).toContain('RU-nutrition-concept');
    expect(engine.decide(context).content.nutritionControls).toBe(true);
    // Le même client guidé en français ne les voit qu'après avoir accepté l'aide (RU5)
    const french = makeContext({ guidanceMode: 'guided' });
    expect(engine.decide(french).content.nutritionControls).toBe(false);
  });

  it('aide acceptée : kcal affichées et commandes là pour les masquer (RU5)', () => {
    const { content } = engine.decide(alexeiContext());
    expect(content.showNutrition).toBe(true);
    expect(content.nutritionControls).toBe(true);
  });

  it('un choix explicite garde les commandes, même pour masquer les kcal', () => {
    const hidden = engine.decide(makeContext({}, { nutritionChoice: false }));
    expect(hidden.content.nutritionControls).toBe(true);
    const protein = engine.decide(makeContext({}, { proteinMode: true }));
    expect(protein.content.nutritionControls).toBe(true);
  });

  it('masquer l’emporte sur toute règle, aide acceptée comprise', () => {
    const dismissed = { nutritionControlsDismissed: true };
    const affinity = engine.decide(makeContext(dismissed, { affinity: proteinAffinity }));
    expect(affinity.content.nutritionControls).toBe(false);
    const guided = engine.decide(alexeiContext(dismissed));
    expect(guided.content.nutritionControls).toBe(false);
    expect(guided.content.showNutrition).toBe(false);
  });

  it('filtres déjà utilisés dans la session : ils restent en tête', () => {
    const context = makeContext({ dietaryFiltersUsed: true });
    expect(engine.decide(context).content.dietaryControls).toBe(true);
  });

  it('pâtes sans gluten choisies : les filtres passent en tête', () => {
    const context = makeContext({ glutenFreeChosen: true });
    expect(engine.decide(context).content.dietaryControls).toBe(true);
    expect(engine.decide(context).content.nutritionControls).toBe(false);
  });

  it('l’aperçu « avant » (sans règles utilisateur) ne montre aucune commande', () => {
    const standard = new StaticRulesEngine(RULES.filter((rule) => rule.axis !== 'user'));
    const context = alexeiContext({ dietaryFiltersUsed: true, glutenFreeChosen: true });
    const { content } = standard.decide(context);
    expect(content.nutritionControls).toBe(false);
    expect(content.dietaryControls).toBe(false);
  });
});

describe('aucune allergie ni aucun régime déduit (D4, D9)', () => {
  it('les règles lisant un signal alimentaire ne font que montrer les filtres', () => {
    const dietarySignals: FactName[] = ['glutenFreeChosen', 'dietaryFiltersUsed'];
    const readers = RULES.filter((rule) =>
      factsRead(rule.when).some((fact) => dietarySignals.includes(fact)),
    );
    expect(readers.map((rule) => rule.id).sort()).toEqual([
      'RU-dietary-gluten-free',
      'RU-dietary-used',
    ]);
    for (const rule of readers) expect(rule.patch).toEqual({ content: { dietaryControls: true } });
  });

  it('aucune règle ne masque les filtres : l’accès aux allergènes reste pour tous', () => {
    for (const rule of RULES) expect(rule.patch.content?.dietaryControls).not.toBe(false);
  });

  it('le modèle utilisateur ne déduit jamais de contrainte alimentaire', () => {
    const config = {
      regularMinOrders: THRESHOLDS.regularMinOrders,
      guidanceEnterScore: THRESHOLDS.guidance.enterScore,
      pace: THRESHOLDS.pace,
    };
    const user = deriveUserModel(
      {
        ...makeContext({ language: 'ru', guidanceMode: 'guided', glutenFreeChosen: true }),
        affinity: proteinAffinity,
        nutritionChoice: true,
        proteinMode: true,
      },
      config,
      null,
      0,
    );
    expect(user.dietary.source).toBe('default');
    expect(user.dietary.value).toEqual({ avoidedAllergens: [], diets: [] });
  });
});
