import { describe, expect, it } from 'vitest';
import { catalog } from '../../../test/catalogFixture';
import { INITIAL_SESSION, sessionReducer } from '../../domain/session/session';
import { AFFINITY_THRESHOLDS } from './affinity.config';
import { contradictsAffinity, detectAffinity } from './affinity';

describe('affinité de session', () => {
  const chicken = { ...catalog.byId.get('top-poulet')!, dietTags: [{ code: 'poultry' }] } as const;
  const veggie = {
    ...catalog.byId.get('pasta-penne')!,
    dietTags: [{ code: 'vegetarian' }],
  } as const;
  const product = { ...chicken, dietTags: [...chicken.dietTags] };
  const other = { ...veggie, dietTags: [...veggie.dietTags] };
  const viewToppings = (ms: number) => (section: string) =>
    section === 'compose:toppings' ? ms : 0;

  it('exige un choix concordant et huit secondes dans la section correspondante', () => {
    const min = AFFINITY_THRESHOLDS.sectionMs;
    expect(detectAffinity(undefined, viewToppings(min), catalog.byId)).toBeNull();
    expect(detectAffinity(product, () => 0, catalog.byId)).toBeNull();
    expect(detectAffinity(product, viewToppings(min - 1), catalog.byId)).toBeNull();
    expect(detectAffinity(product, viewToppings(min), catalog.byId)).toMatchObject({
      targetId: product.id,
      tendency: 'meat',
      protein: true,
    });
  });

  it('abandonne l’affinité après un choix contraire et respecte le refus pour la session', () => {
    const affinity = detectAffinity(
      product,
      viewToppings(AFFINITY_THRESHOLDS.sectionMs),
      catalog.byId,
    )!;
    expect(contradictsAffinity(affinity, other, catalog.byId)).toBe(true);
    const inferred = sessionReducer(INITIAL_SESSION, { type: 'setAffinity', affinity });
    const dismissed = sessionReducer(inferred, { type: 'dismissAffinity' });
    expect(dismissed.affinity).toBeNull();
    expect(sessionReducer(dismissed, { type: 'setAffinity', affinity })).toBe(dismissed);
    expect(sessionReducer(dismissed, { type: 'reset' })).toBe(INITIAL_SESSION);
  });
});
