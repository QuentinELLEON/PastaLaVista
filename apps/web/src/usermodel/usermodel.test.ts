import { describe, expect, it } from 'vitest';
import type { HelpAnswer } from '@pastalavista/shared';
import { makeContext } from '../../test/factories';
import { StaticRulesEngine } from '../adaptation/engine/engine';
import { THRESHOLDS } from '../adaptation/rules/thresholds.config';
import { arbitrate } from './arbitration/arbitrate';
import { deriveUserModel, type UserObservations } from './deriveUserModel';
import { defaultFacet, facet } from './facets/facet';

const config = {
  regularMinOrders: THRESHOLDS.regularMinOrders,
  guidanceEnterScore: THRESHOLDS.guidance.enterScore,
  pace: THRESHOLDS.pace,
};

const observations = (overrides: Partial<UserObservations> = {}): UserObservations => ({
  device: 'kiosk',
  language: 'fr',
  customerId: null,
  customerOrderCount: 0,
  guidanceMode: 'standard',
  guidanceScore: 0,
  helpAnswer: 'none',
  ...overrides,
});

const model = (overrides: Partial<UserObservations> = {}) =>
  deriveUserModel(observations(overrides), config, null, 0);

describe('arbitrage entre sources', () => {
  const start = defaultFacet<boolean>(false);

  it.each([true, false])(
    'un choix explicite (%s) l’emporte sur le compte et la déduction',
    (on) => {
      const result = arbitrate(
        start,
        facet(!on, 'account'),
        facet(on, 'explicit'),
        facet(!on, 'inferred'),
      );
      expect(result).toMatchObject({ value: on, source: 'explicit' });
    },
  );

  it('le compte l’emporte sur une déduction ; sans candidat, la valeur de départ reste', () => {
    expect(arbitrate(start, facet(true, 'account'), facet(false, 'inferred')).value).toBe(true);
    expect(arbitrate(start, null)).toBe(start);
  });

  it('à source égale, la valeur la plus récente l’emporte', () => {
    const older = { ...facet(true, 'explicit'), since: 10 };
    const newer = { ...facet(false, 'explicit'), since: 20 };
    expect(arbitrate(start, newer, older).value).toBe(false);
  });
});

describe('modèle utilisateur', () => {
  it('au départ : invité, autonome, pas pressé, groupe inconnu', () => {
    const user = model();
    expect(user.identity).toMatchObject({ value: 'guest', source: 'default' });
    expect(user.guidance.value).toBe('autonomous');
    expect(user.pace.value).toBe('free');
    expect(user.party.value).toBe('unknown');
    expect(user.language.source).toBe('default');
  });

  it('être reconnu comme habitué ne dit rien du rythme', () => {
    const user = model({ customerId: 'cust-jeremy', customerOrderCount: 5 });
    expect(user.identity).toMatchObject({ value: 'regular', source: 'account' });
    expect(user.pace).toMatchObject({ value: 'free', source: 'default' });
    expect(model({ customerId: 'c', customerOrderCount: 1 }).identity.value).toBe('known');
  });

  it('les dimensions restent indépendantes : une langue ne fait pas guider', () => {
    const user = model({ language: 'ru' });
    expect(user.language).toMatchObject({ value: 'ru', source: 'explicit' });
    expect(user.guidance.value).toBe('autonomous');
  });

  it('date une dimension à son changement seulement', () => {
    const first = deriveUserModel(observations(), config, null, 100);
    const second = deriveUserModel(observations({ language: 'ru' }), config, first, 200);
    expect(second.identity.since).toBe(100);
    expect(second.language.since).toBe(200);
  });

  it('sans modèle précédent (fin de session), tout repart de zéro', () => {
    const fresh = deriveUserModel(observations(), config, null, 500);
    expect(Object.values(fresh).every((entry) => entry.since === 500)).toBe(true);
    expect(Object.values(fresh).every((entry) => entry.source === 'default')).toBe(true);
  });
});

describe('cohérence entre la dimension « accompagnement » et les règles', () => {
  const engine = new StaticRulesEngine();
  const cases = (['kiosk', 'smartphone'] as const).flatMap((device) =>
    (['standard', 'guided'] as const).flatMap((guidanceMode) =>
      [0, THRESHOLDS.guidance.enterScore].flatMap((guidanceScore) =>
        (['none', 'accepted', 'declined'] as HelpAnswer[]).map((helpAnswer) => ({
          device,
          guidanceMode,
          guidanceScore,
          helpAnswer,
        })),
      ),
    ),
  );

  it.each(cases)(
    '$device, mode $guidanceMode, score $guidanceScore, réponse $helpAnswer',
    (current) => {
      const { config: ui, firedRuleIds } = engine.explain(makeContext(current));
      const { value } = makeContext(current).user.guidance;
      expect(value === 'offered').toBe(ui.dialogue.helpPrompt);
      expect(value === 'guided').toBe(firedRuleIds.includes('RU5'));
    },
  );
});
