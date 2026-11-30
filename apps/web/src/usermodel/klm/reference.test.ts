import { describe, expect, it } from 'vitest';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { actionReferenceMs, CHOICE_MS, CONFIRMATION_MS, klmExpertTimeMs } from './reference';

describe('références KLM', () => {
  it('compte la pression et le relâchement pour obtenir les durées expertes', () => {
    expect(CHOICE_MS).toBe(2650);
    expect(CONFIRMATION_MS).toBe(1300);
    expect(klmExpertTimeMs({ choices: 7, confirmations: 6, readingMs: 0 })).toBe(26_350);
  });

  it('ajoute le budget de lecture et ramène le total à un appui', () => {
    const { klmScreens } = THRESHOLDS;
    expect(actionReferenceMs('compose', klmScreens)).toBe((2650 + 1300 + 9000) / 2);
    expect(actionReferenceMs('compose:toppings', klmScreens)).toBe((2650 + 1300 + 11_000) / 2);
    expect(actionReferenceMs('compose:sauce', klmScreens)).toBe(
      actionReferenceMs('compose', klmScreens),
    );
    expect(actionReferenceMs('autre', klmScreens)).toBe(actionReferenceMs('default', klmScreens));
  });
});
