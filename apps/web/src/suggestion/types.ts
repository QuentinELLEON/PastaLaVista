import type { OfferId, OrderLine, ProductDto, UiConfig } from '@pastalavista/shared';
import type { Catalog } from '../domain/catalog/catalog';
import type { ProductAffinity } from '../shared/affinities';

export type SuggestionMode = UiConfig['content']['upsell'];

/** Moments où le client voit des suggestions : l'onglet, après l'ajout d'un plat, avant de payer. */
export const SUGGESTION_PLACEMENTS = ['for-you', 'after-add', 'checkout'] as const;
export type SuggestionPlacement = (typeof SUGGESTION_PLACEMENTS)[number];

export type SuggestionKind = 'product' | 'drink' | 'dessert' | 'protein' | 'offer';

/** Pourquoi une suggestion est faite : chaque code correspond à une source de candidats. */
export type SuggestionReason =
  | 'affinity'
  | 'popular'
  | 'discovery'
  | 'group-offer'
  | 'additional-protein'
  | 'complementary-drink'
  | 'complementary-dessert';

/**
 * Règle de suggestion, exprimée en données : quel emplacement, quelle source, combien au plus.
 * L'ordre des règles d'un emplacement est l'ordre des candidats avant classement.
 */
export interface SuggestionRule {
  readonly id: string;
  readonly summary: string;
  readonly placement: SuggestionPlacement;
  readonly reason: SuggestionReason;
  readonly maxItems: number;
  /** La règle ne s'applique que dans ces modes de vente additionnelle. */
  readonly modes?: readonly SuggestionMode[];
  /** Le panier contient déjà ce type de produit (seul ou dans une formule) : rien à compléter. */
  readonly skipWhenCartHas?: 'drink' | 'dessert';
}

export interface SuggestionPolicy {
  readonly limits: Readonly<Record<SuggestionPlacement, number>>;
  readonly rules: readonly SuggestionRule[];
}

export type SuggestionTarget =
  | { readonly kind: 'product' | 'drink' | 'dessert' | 'offer'; readonly targetLineId: null }
  | { readonly kind: 'protein'; readonly targetLineId: string };

export type SuggestionCandidate = SuggestionTarget & {
  /** Produit proposé, ou identifiant de l'offre pour `offer`. */
  readonly productId: string;
  readonly reason: SuggestionReason;
  readonly ruleId: string;
};

export type Suggestion = SuggestionTarget & {
  id: string;
  placement: SuggestionPlacement;
  products: ProductDto[];
  /** Offre proposée (pour `offer` uniquement). */
  offerId: OfferId | null;
  reason: SuggestionReason;
  ruleId: string;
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
}

export interface SuggestionEngine {
  suggest(input: SuggestionInput): Suggestion[];
}
