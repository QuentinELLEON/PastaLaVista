import { describe, expect, it } from 'vitest';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { facet } from '../facets/facet';
import type { Pace } from '../facets/types';
import { detectPace } from './pace';

const samples = (ratios: number[]) =>
  ratios.map((ratio, index) => {
    const referenceMs = (index + 1) * 1000;
    return { delayMs: ratio * referenceMs, referenceMs };
  });

describe('rythme rapide (D6)', () => {
  it('propose après quatre appuis si la médiane normalisée est sous 0,5', () => {
    const result = detectPace('kiosk', samples([0.7, 0.2, 0.4, 0.3]), THRESHOLDS.pace, undefined);
    expect(result).toMatchObject({ value: 'offered', source: 'inferred' });
  });

  it.each([
    { ratios: [0.1, 0.1, 0.1] },
    { ratios: [0.5, 0.5, 0.5, 0.5] },
    { ratios: [0.1, 0.5, 0.7, 0.8] },
  ])('garde le rythme libre pour $ratios', ({ ratios }) => {
    expect(detectPace('kiosk', samples(ratios), THRESHOLDS.pace, undefined).value).toBe('free');
  });

  it('ne déclenche pas de proposition sur smartphone', () => {
    expect(
      detectPace('smartphone', samples([0.1, 0.1, 0.1, 0.1]), THRESHOLDS.pace, undefined).value,
    ).toBe('free');
  });

  it.each(['free', 'hurried'] as const)('préserve le choix explicite %s', (choice) => {
    const previous = facet<Pace>(choice, 'explicit');
    expect(detectPace('kiosk', samples([0.1, 0.1, 0.1, 0.1]), THRESHOLDS.pace, previous)).toBe(
      previous,
    );
  });
});
