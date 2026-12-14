import type { FeatureConfig, GuardConfig } from '../../usermodel/detectors/difficultyModel';
import { THRESHOLDS } from './thresholds.config';

/**
 * Réglages de la solution avec IA (L22) : toutes ces valeurs sont des HYPOTHÈSES, non calibrées
 * sur des clients réels.
 */
export const DIFFICULTY_CONFIG: FeatureConfig & GuardConfig = {
  windowSize: THRESHOLDS.slowness.windowSize,
  /** Un délai égal à 3 fois la référence (1 + 2) vaut une lenteur pleine. */
  slownessSpan: 2,
  saturation: {
    backAndForth: THRESHOLDS.backAndForth.saturationCount,
    missedTaps: THRESHOLDS.missedTaps.saturationCount,
    repeatedTaps: 3,
    disabledTaps: 2,
    scrollReversals: 3,
    quickRemoves: 2,
    rejectedCodes: 2,
  },
  /** Moins d'observations que cela : aucune décision. */
  minObservations: 4,
  /** Sans aucun accroc, la probabilité reste sous le seuil de sortie (D5 et D11). */
  withoutErrorCap: THRESHOLDS.guidance.exitScore - 0.01,
};

/** Coût d'une IHM candidate (N2), en secondes équivalentes. */
export const UI_COST = {
  /** Coût de chaque aide ajoutée : lecture, défilement ou appui supplémentaire. */
  settingSeconds: {
    largeTargets: 0.8,
    optionRows: 0.8,
    descriptions: 2.5,
    nutrition: 1,
    payGuide: 1.5,
    review: 1.3,
  },
  /** Coût d'un besoin laissé sans réponse. */
  unmetNeedSeconds: 5,
  /** Coût de chaque réglage qui change par rapport à l'IHM précédente. */
  instabilitySeconds: 0.5,
  /** Sous cette probabilité de difficulté, aucun besoin d'aide n'est compté. */
  needFloor: THRESHOLDS.guidance.exitScore,
  /** Besoin de descriptions pour qui ne lit pas l'interface en français. */
  foreignLanguageNeed: 0.6,
} as const;
