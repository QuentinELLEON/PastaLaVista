import type {
  Device,
  DisplaySettings,
  DraftProblem,
  GuidanceMode,
  HelpAnswer,
  Locale,
  UiConfig,
} from '@pastalavista/shared';
import type { Party, PresenceSensor } from '../../sensing/presence/PresenceSensor';
import type { DietaryFilters } from '../../shared/dietary';
import type { ProductAffinity } from '../../shared/affinities';
import type { CameraControls } from '../../usermodel/provider/usePartyPresence';
import type { SignalCollector } from '../context/signalCollector';
import type { Context } from '../context/types';

/** Ce que l'application sait du client et de son appareil : l'unique entrée du fournisseur. */
export interface AdaptationInputs {
  device: Device;
  language: Locale;
  customerId: string | null;
  customerOrderCount: number;
  helpAnswer: HelpAnswer;
  paceAnswer?: HelpAnswer;
  helpRequested: boolean;
  nutritionChoice?: boolean | null;
  dietaryFilters?: DietaryFilters;
  affinity?: ProductAffinity | null;
  proteinMode?: boolean;
  nutritionControlsDismissed?: boolean;
  dietaryFiltersUsed?: boolean;
  highContrast: boolean;
  requested?: DisplaySettings;
  handoverReceived: boolean;
  draftProblem: DraftProblem;
}

export interface Guidance {
  score: number;
  mode: GuidanceMode;
}

export interface AdaptationValue {
  /** Configuration appliquée à l'IHM. */
  config: UiConfig;
  context: Context;
  firedRuleIds: string[];
  /** Mode de guidage inféré en ce moment (peut précéder le mode appliqué jusqu'à la prochaine frontière d'étape). */
  inferred: Guidance;
  collector: SignalCollector;
  /** À appeler quand l'écran ou l'étape change : c'est là que le profil inféré est appliqué. */
  markStepBoundary: (screenId: string) => void;
  /** Applique immédiatement un mode de guidage (par défaut le mode inféré) : démonstration, réponse explicite du client. */
  commitNow: (mode?: GuidanceMode) => void;
  /** Repart d'un profil neutre (fin de session, changement de persona en démonstration). */
  resetGuidance: () => void;
  /** Nombre de plats du panier, d'où le groupe est déduit (L33). */
  observeCartDishes: (dishes: number) => void;
  /** Un produit sans gluten a été choisi : de quoi montrer les filtres, rien de plus (L32). */
  observeGlutenFreeChoice: (chosen: boolean) => void;
  /** Démonstration seulement : impose un groupe, effacé par `resetGuidance`. */
  simulateParty: (party: Exclude<Party, 'unknown'>) => void;
  setPresenceSensor: (sensor: PresenceSensor) => void;
  camera: CameraControls;
  /** Démonstration « avant / après » : affiche l'IHM sans les règles « utilisateur ». */
  standardPreview: boolean;
  setStandardPreview: (enabled: boolean) => void;
}
