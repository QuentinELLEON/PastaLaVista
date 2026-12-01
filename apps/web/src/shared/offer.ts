export interface OfferState {
  /** Réponse du client ; seule une acceptation peut modifier un prix. */
  answer: 'none' | 'accepted' | 'declined';
  /** Passage à l'écran de paiement où l'offre a été montrée pour la première fois. */
  seenVisit: string | null;
}

export const INITIAL_OFFER_STATE: OfferState = { answer: 'none', seenVisit: null };
