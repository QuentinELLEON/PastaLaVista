import type { Device, GuidanceMode, HelpAnswer } from '@pastalavista/shared';
import { arbitrate } from '../arbitration/arbitrate';
import { defaultFacet, facet } from '../facets/facet';
import type { Facet, Guidance } from '../facets/types';

export interface GuidanceObservation {
  device: Device;
  /** Mode déduit du comportement et appliqué à la frontière d'étape. */
  guidanceMode: GuidanceMode;
  guidanceScore: number;
  helpAnswer: HelpAnswer;
}

/** Tolérance pour comparer un score décimal au seuil. */
const SCORE_TOLERANCE = 1e-9;

/** Difficultés observées : à la borne, le score suffit sans attendre la frontière d'étape. */
function fromBehaviour(
  { device, guidanceMode, guidanceScore }: GuidanceObservation,
  enterScore: number,
): Facet<Guidance> | null {
  const reached = device === 'kiosk' && guidanceScore >= enterScore - SCORE_TOLERANCE;
  if (guidanceMode !== 'guided' && !reached) return null;
  return facet<Guidance>('offered', 'inferred', [`score:${guidanceScore.toFixed(2)}`]);
}

/** Réponse du client : le refus tient pour la session ; l'accord vaut tant que le mode reste actif. */
function fromAnswer({ helpAnswer, guidanceMode }: GuidanceObservation): Facet<Guidance> | null {
  if (helpAnswer === 'declined') {
    return facet<Guidance>('autonomous', 'explicit', ['help:declined']);
  }
  if (helpAnswer !== 'accepted') return null;
  return guidanceMode === 'guided'
    ? facet<Guidance>('guided', 'explicit', ['help:accepted'])
    : // Les difficultés ont disparu depuis l'accord : retour à l'autonomie, sans nouvelle offre
      facet<Guidance>('autonomous', 'explicit', ['help:accepted', 'signals:subsided']);
}

export function detectGuidance(
  observation: GuidanceObservation,
  enterScore: number,
): Facet<Guidance> {
  return arbitrate(
    defaultFacet<Guidance>('autonomous'),
    fromBehaviour(observation, enterScore),
    fromAnswer(observation),
  );
}
