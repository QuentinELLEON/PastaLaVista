import { describe, expect, it } from 'vitest';
import type { Rule } from '@pastalavista/shared';
import { KEY_RESOLUTIONS } from './keyResolutions';
import { RULES } from './rules.data';
import { THRESHOLDS, resolveThreshold } from './thresholds.config';
import { validateRules } from './validateRules';

describe('rules.data', () => {
  it('contient RU1-RU8 et RD1-RD6 du catalogue (RD6 en deux règles)', () => {
    const ids = RULES.map((rule) => rule.id);
    for (const expected of [
      'RU1',
      'RU2',
      'RU3',
      'RU4',
      'RU5',
      'RU6',
      'RU7',
      'RU8',
      'RD1',
      'RD2',
      'RD3',
      'RD4',
      'RD5',
    ]) {
      expect(ids).toContain(expected);
    }
    expect(ids.filter((id) => id.startsWith('RD6'))).toHaveLength(2);
  });

  it('est valide : schéma, identifiants uniques, seuils existants, axes autorisés', () => {
    expect(validateRules(RULES)).toEqual([]);
  });

  it('le dispositif décide de la disposition : aucune règle « utilisateur » n’écrit dans layout', () => {
    for (const rule of RULES.filter((r) => r.axis === 'user')) {
      expect(Object.keys(rule.patch)).not.toContain('layout');
    }
  });

  it('refuse une règle utilisateur qui écrit la disposition', () => {
    const bad: Rule = { ...RULES[1]!, id: 'BAD', patch: { layout: 'smartphone' } };
    expect(validateRules([bad])).toContain("BAD : l'axe « user » ne peut pas écrire « layout »");
  });

  it('refuse deux règles qui écrivent la même clé sans résolution déclarée', () => {
    const rival: Rule = {
      ...RULES.find((rule) => rule.id === 'RD4')!,
      id: 'RIVAL',
      patch: { dialogue: { codeEntryFallback: false } },
    };
    expect(validateRules([...RULES, rival])).toContain(
      'dialogue.codeEntryFallback : écrit par RD4, RIVAL sans résolution déclarée',
    );
  });

  it('refuse des priorités contraires à la résolution déclarée', () => {
    const lowered = RULES.map((rule) => (rule.id === 'RU7' ? { ...rule, priority: 200 } : rule));
    expect(validateRules(lowered)).toContain(
      'content.upsell : les priorités ne suivent pas la résolution déclarée',
    );
  });

  it('chaque résolution déclarée correspond à un conflit réel', () => {
    for (const resolution of KEY_RESOLUTIONS) {
      const [section, key] = resolution.key.split('.');
      const writers = RULES.filter((rule) => {
        const patch = rule.patch as Record<string, unknown>;
        const value = patch[section!];
        return key === undefined
          ? value !== undefined
          : typeof value === 'object' && value !== null && key in value;
      }).map((rule) => rule.id);
      expect([...writers].sort()).toEqual([...resolution.weakestToStrongest].sort());
    }
  });

  it('refuse un seuil inexistant et un identifiant en double', () => {
    const missing: Rule = {
      ...RULES[1]!,
      id: 'X',
      when: { fact: 'guidanceScore', op: 'gte', value: { threshold: 'nope' } },
    };
    expect(validateRules([missing])).toContain('X : seuil « nope » introuvable');
    const regular = RULES.find((rule) => rule.id === 'RU1')!;
    expect(validateRules([regular, regular])).toContain('RU1 : identifiant en double');
  });
});

describe('thresholds.config', () => {
  it('reprend les hypothèses du projet', () => {
    expect(THRESHOLDS.regularMinOrders).toBe(3);
    expect(THRESHOLDS.guidance).toMatchObject({
      enterScore: 0.6,
      exitScore: 0.3,
      exitStabilityMs: 20_000,
    });
    expect(THRESHOLDS.guidance.weights).toEqual({
      slowness: 0.4,
      backAndForth: 0.3,
      missedTaps: 0.3,
    });
    expect(THRESHOLDS.slowness.factor).toBe(2);
    expect(THRESHOLDS.inactivity).toMatchObject({
      standardMs: 60_000,
      guidedMs: 120_000,
      warningMs: 20_000,
    });
  });

  it('les poids du score de guidage totalisent 1', () => {
    const total = Object.values(THRESHOLDS.guidance.weights).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it('résout un seuil par son chemin et refuse un chemin inconnu', () => {
    expect(resolveThreshold('inactivity.guidedMs')).toBe(120_000);
    expect(() => resolveThreshold('inactivity.nope')).toThrow(/inconnu/);
    expect(() => resolveThreshold('inactivity')).toThrow(/scalaire/);
  });
});
