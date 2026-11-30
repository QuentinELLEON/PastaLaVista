import type { Device } from '@pastalavista/shared';
import { defaultFacet, facet } from '../facets/facet';
import type { Facet, Pace } from '../facets/types';
import { medianActionRatio, type ActionDelay } from './actionTiming';

export interface PaceThresholds {
  windowSize: number;
  maximumRatio: number;
}

export function detectPace(
  device: Device,
  cleanActionDelays: readonly ActionDelay[] | undefined,
  thresholds: PaceThresholds,
  previous: Facet<Pace> | undefined,
): Facet<Pace> {
  // Une proposition ou un choix explicite conserve la priorité jusqu'à la fin de la session.
  if (previous?.source === 'explicit' || previous?.value === 'offered') return previous;
  if (device !== 'kiosk' || !cleanActionDelays) return defaultFacet('free');
  const ratio = medianActionRatio(cleanActionDelays, thresholds.windowSize);
  if (ratio === null || ratio >= thresholds.maximumRatio) return defaultFacet('free');
  return facet('offered', 'inferred', [
    `pace:actions:${thresholds.windowSize}`,
    `pace:median-ratio:${ratio.toFixed(2)}`,
  ]);
}
