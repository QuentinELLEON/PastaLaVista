import type { OfferId, OrderLine, ProductDto, UiConfig } from '@pastalavista/shared';
import type { Catalog } from '../domain/catalog/catalog';
import type { FoodTendency, ProductAffinity } from '../shared/affinities';

export type SuggestionMode = UiConfig['content']['upsell'];

/** Moments où le client voit des suggestions : l'onglet, après l'ajout d'un plat, avant de payer. */
export const SUGGESTION_PLACEMENTS = ['for-you', 'after-add', 'checkout'] as const;
export type SuggestionPlacement = (typeof SUGGESTION_PLACEMENTS)[number];

/** `topping` : garniture ou extra ajouté à un plat du panier (`targetLineId`). */
export type SuggestionKind = 'product' | 'drink' | 'dessert' | 'topping' | 'offer';

/** Pourquoi une suggestion est faite : chaque code correspond à une source de candidats. */
export type SuggestionReason =
  | 'affinity'
  | 'popular'
  | 'discovery'
  | 'reorder'
  | 'protein-rich'
  | 'signature'
  | 'variety'
  | 'tendency'
  | 'group-offer'
  | 'additional-protein'
  | 'usual-addon'
  | 'matching-topping'
  | 'drink-for-each'
  | 'complementary-drink'
  | 'complementary-dessert';

/**
 * Stratégie de suggestion (L35) : une par facette du modèle utilisateur. `standard` est l'IHM
 * sans adaptation, toujours active ; les autres s'ajoutent quand l'adaptation les active.
 */
export type SuggestionStrategyId =
  'standard' | 'hurried' | 'guided' | 'regular' | 'group' | 'protein' | 'tendency';

export interface SuggestionStrategy {
  readonly id: SuggestionStrategyId;
  /** Facette du modèle utilisateur qui la porte (preuve dans le panneau de développement). */
  readonly facet: string;
  readonly summary: string;
  /** Plafonds propres à la stratégie : le plus restrictif des stratégies actives l'emporte. */
  readonly limits?: Readonly<Partial<Record<SuggestionPlacement, number>>>;
}

/**
 * Règle de suggestion, exprimée en données : quel emplacement, quelle source, combien au plus.
 * L'ordre des règles d'un emplacement est l'ordre des candidats avant classement.
 */
export interface SuggestionRule {
  readonly id: string;
  readonly strategy: SuggestionStrategyId;
  readonly summary: string;
  readonly placement: SuggestionPlacement;
  readonly reason: SuggestionReason;
  readonly maxItems: number;
  /** La règle ne s'applique que dans ces modes de vente additionnelle. */
  readonly modes?: readonly SuggestionMode[];
  /** Le panier contient déjà ce type de produit (seul ou dans une formule) : rien à compléter. */
  readonly skipWhenCartHas?: 'drink' | 'dessert';
  /** Les candidats de la règle passent du plus au moins protéiné. */
  readonly order?: 'protein';
}

export interface SuggestionPolicy {
  readonly limits: Readonly<Record<SuggestionPlacement, number>>;
  /** Ordre de priorité : les candidats d'une stratégie passent avant ceux des suivantes. */
  readonly strategies: readonly SuggestionStrategy[];
  readonly rules: readonly SuggestionRule[];
}

export type SuggestionTarget =
  | { readonly kind: 'product' | 'drink' | 'dessert' | 'offer'; readonly targetLineId: null }
  | { readonly kind: 'topping'; readonly targetLineId: string };

export type SuggestionCandidate = SuggestionTarget & {
  /** Produit proposé, ou identifiant de l'offre pour `offer`. */
  readonly productId: string;
  readonly reason: SuggestionReason;
  readonly ruleId: string;
  readonly strategy: SuggestionStrategyId;
};

export type Suggestion = SuggestionTarget & {
  id: string;
  placement: SuggestionPlacement;
  products: ProductDto[];
  /** Offre proposée (pour `offer` uniquement). */
  offerId: OfferId | null;
  reason: SuggestionReason;
  ruleId: string;
  strategy: SuggestionStrategyId;
};

export interface SuggestionInput {
  placement: SuggestionPlacement;
  policy: SuggestionPolicy;
  mode: SuggestionMode;
  catalog: Catalog;
  cart: readonly OrderLine[];
  mandatoryFilters?: readonly ((candidate: SuggestionCandidate) => boolean)[];
  /** Types de suggestion refusés pendant la session : ils ne reviennent pas. */
  declined?: ReadonlySet<SuggestionKind>;
  stepClosed?: boolean;
  /** Ligne du plat qui vient d'être ajouté (emplacement `after-add`). */
  targetLineId?: string | null;
  affinity?: ProductAffinity | null;
  /** Offre décidée par les règles d'adaptation et encore à proposer (emplacement `checkout`). */
  groupOffer?: OfferId | null;
  /** Stratégies activées par l'adaptation ; `standard` s'applique toujours. */
  strategies?: ReadonlySet<SuggestionStrategyId>;
  /** Lignes des commandes passées du client reconnu (habituelle et récentes), session seulement. */
  history?: readonly OrderLine[];
  /** Tendance végé ou viande déduite (D4) : oriente les suggestions, jamais un filtre. */
  tendency?: FoodTendency | null;
}

export interface SuggestionEngine {
  suggest(input: SuggestionInput): Suggestion[];
}
