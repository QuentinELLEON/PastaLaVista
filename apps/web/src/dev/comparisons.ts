import { DISPLAY_SETTING_NAMES, type DisplaySettingName } from '@pastalavista/shared';
import type { SessionState } from '../domain/session/session';
import { forgetRequests } from '../domain/session/displaySettings';
import { EMPTY_DIETARY_FILTERS } from '../shared/dietary';
import { INITIAL_OFFER_STATE } from '../shared/offer';

/**
 * Comparaisons « avant / après » de docs/conception/08, section 3. DONNÉES DE DÉMONSTRATION.
 * La commande (panier, assiette, étape, mode, langue, brouillon) n'est jamais touchée.
 */
export interface Comparison {
  id: 'connected' | 'hurried' | 'protein' | 'guided' | 'filters' | 'party';
  title: string;
  /** Où regarder pour voir la différence. */
  where: string;
  /** Choix du client activés « après ». */
  session?: Partial<SessionState>;
  /** Compte de démonstration à connecter « après » (authentification simulée). */
  accountId?: string;
  party?: 'accompanied';
  /** Rejoue des difficultés observées, nécessaires au maintien du mode guidé. */
  difficulties?: boolean;
}

const KEPT_SETTINGS: readonly DisplaySettingName[] = [
  'highContrast',
  'language',
  'textScale',
  'theme',
];

/** « Avant » : un client dont on ne sait rien et qui n'a rien choisi. */
export const STANDARD_CHOICES: Partial<SessionState> = {
  customer: null,
  sessionToken: null,
  kioskLogin: null,
  helpAnswer: 'none',
  helpRequested: false,
  paceAnswer: 'none',
  expressSuggestionUsed: false,
  duoOffer: INITIAL_OFFER_STATE,
  proteinMode: false,
  dietaryFilters: EMPTY_DIETARY_FILTERS,
  affinity: null,
  affinityDismissed: false,
};

export const COMPARISONS: readonly Comparison[] = [
  {
    id: 'connected',
    title: '3.1 Standard / connecté',
    where:
      'Accueil : habituelle et favoris. « Pour vous » : ses plats déjà commandés. Paiement : carte enregistrée.',
    accountId: 'cust-jeremy',
  },
  {
    id: 'hurried',
    title: '3.2 Standard / pressé',
    where: 'Menu : un plat populaire mène au paiement, avec une seule suggestion.',
    session: { paceAnswer: 'accepted' },
  },
  {
    id: 'protein',
    title: '3.3 Standard / protéines',
    where:
      'Menu trié, grammes affichés. « Pour vous » : compositions les plus protéinées. Après un plat : poulet.',
    session: { proteinMode: true },
  },
  {
    id: 'guided',
    title: '3.4 Standard / guidé',
    where:
      '« Pour vous » : trois plats expliqués. Composition : lignes larges. Paiement : « Où payer », sans suggestion.',
    session: { helpAnswer: 'accepted' },
    difficulties: true,
  },
  {
    id: 'filters',
    title: '3.5 Standard / filtres',
    where:
      'Menu : produits signalés dans leur rubrique (exemple : gluten évité), absents de « Pour vous » et des suggestions.',
    session: { dietaryFilters: { avoidedAllergens: ['gluten'], diets: [] } },
  },
  {
    id: 'party',
    title: '3.6 Seul / accompagné',
    where:
      '« Pour vous » : de quoi varier. Paiement : offre duo à la place de la boisson. En vrai, deux plats suffisent (L33).',
    party: 'accompanied',
  },
];

/** État de session d'un côté de la comparaison : seuls les choix et le compte changent. */
export function comparisonSession(
  state: SessionState,
  choices: Partial<SessionState> = {},
): SessionState {
  // L'accessibilité et la langue sont gardées : on compare les adaptations
  const others = DISPLAY_SETTING_NAMES.filter((name) => !KEPT_SETTINGS.includes(name));
  const display = { ...forgetRequests(state.display, others), refused: [] };
  return { ...state, ...STANDARD_CHOICES, display, ...choices };
}

/** 3.7 : plat de la commande que le « smartphone » prépare avant d'arriver. */
export const RELAY_PRODUCT_ID = 'comp-classique';
