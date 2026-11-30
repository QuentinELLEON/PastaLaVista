/** Délai d'une action et référence de l'écran, en millisecondes. */
export interface ActionDelay {
  delayMs: number;
  referenceMs: number;
}

export function medianActionRatio(
  samples: readonly ActionDelay[],
  windowSize: number,
): number | null {
  if (samples.length < windowSize) return null;
  const ratios = samples
    .slice(-windowSize)
    .map((sample) => sample.delayMs / sample.referenceMs)
    .sort((a, b) => a - b);
  const low = ratios[Math.floor((ratios.length - 1) / 2)];
  const high = ratios[Math.floor(ratios.length / 2)];
  return low === undefined || high === undefined ? null : (low + high) / 2;
}
