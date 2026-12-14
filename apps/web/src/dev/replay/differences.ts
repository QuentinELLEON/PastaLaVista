import type { UiConfig } from '@pastalavista/shared';

const SECTIONS = ['content', 'presentation', 'dialogue'] as const;

/** Réglages qui diffèrent entre deux IHM, sous la forme « section.clé : avant → après ». */
export function configDifferences(before: UiConfig, after: UiConfig): string[] {
  return SECTIONS.flatMap((section) => {
    const next = after[section] as Record<string, unknown>;
    return Object.entries(before[section])
      .filter(([key, value]) => next[key] !== value)
      .map(([key, value]) => `${section}.${key} : ${String(value)} → ${String(next[key])}`);
  });
}
