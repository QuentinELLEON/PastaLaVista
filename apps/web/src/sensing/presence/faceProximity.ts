import type { Party } from './PresenceSensor';

/**
 * Seule la largeur des visages est utilisée : les petits, au loin, sont ignorés.
 * Sans visage proche, rien n'est affirmé (`unknown`), pas même que le client est seul.
 */
export function partyFromFaces(
  faceWidths: readonly number[],
  frameWidth: number,
  minWidthRatio: number,
): Party {
  if (frameWidth <= 0) return 'unknown';
  const near = faceWidths.filter((width) => width / frameWidth >= minWidthRatio).length;
  if (near === 0) return 'unknown';
  return near === 1 ? 'alone' : 'accompanied';
}
