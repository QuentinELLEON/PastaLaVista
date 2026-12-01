import { THRESHOLDS } from '../adaptation/rules/thresholds.config';
import { actionReferenceMs } from '../usermodel/klm/reference';

const SLOW_RATIO = THRESHOLDS.slowness.factor + 1;
const REFERENCE_MS = actionReferenceMs('default', THRESHOLDS.klmScreens);

/** Fenêtre complète d'actions lentes, injectée par les outils de démonstration. */
export const SLOW_DELAYS = Array.from({ length: THRESHOLDS.slowness.windowSize }, () => ({
  delayMs: REFERENCE_MS * SLOW_RATIO,
  referenceMs: REFERENCE_MS,
}));
