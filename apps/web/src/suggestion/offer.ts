import {
  OFFERS,
  missingOfferUnits,
  type Offer,
  type OfferId,
  type OfferSlot,
  type OrderLine,
} from '@pastalavista/shared';
import { isLineAvailable } from '../domain/cart/cart';
import type { Catalog } from '../domain/catalog/catalog';
import { dietaryIssue, productLine } from '../domain/catalog/dietary';
import type { DietaryFilters } from '../shared/dietary';
import type { OfferState } from '../shared/offer';

interface OfferCart {
  offer: Offer;
  catalog: Catalog;
  cart: readonly OrderLine[];
  filters: DietaryFilters;
}

/** Lignes qui comptent pour l'offre : disponibles et compatibles avec les filtres choisis. */
function countedLines({ cart, catalog, filters }: OfferCart): OrderLine[] {
  return cart.filter(
    (line) => isLineAvailable(line, catalog) && !dietaryIssue(line, catalog.byId, filters),
  );
}

function missingUnits(input: OfferCart): Record<OfferSlot['id'], number> {
  return missingOfferUnits(countedLines(input), input.catalog.index, input.offer);
}

const isComplete = (missing: Record<OfferSlot['id'], number>) =>
  Object.values(missing).every((count) => count === 0);

/** L'offre n'a de sens que si les filtres laissent au moins un produit par emplacement. */
function isReachable({ offer, catalog, filters }: OfferCart): boolean {
  return offer.slots.every((slot) =>
    catalog.products.some(
      (product) =>
        slot.kinds.includes(product.kind) &&
        !dietaryIssue(productLine(product.id), catalog.byId, filters),
    ),
  );
}

/** Offre à transmettre à l'API : acceptée ET remplie sans produit écarté par un filtre. */
export function activeOfferId(
  state: OfferState,
  catalog: Catalog,
  cart: readonly OrderLine[],
  filters: DietaryFilters,
): OfferId | null {
  const input = { offer: OFFERS.duo, catalog, cart, filters };
  return state.answer === 'accepted' && isComplete(missingUnits(input)) ? input.offer.id : null;
}

export type OfferView =
  | { status: 'hidden' }
  | { status: 'proposed' }
  | { status: 'incomplete'; missing: Record<OfferSlot['id'], number>; hasExcludedLine: boolean }
  | { status: 'applied' };

export interface OfferStepInput {
  /** Décision des règles d'adaptation : le client est, ou se dit, accompagné. */
  offerId: OfferId | null;
  state: OfferState;
  /** Identifiant du passage courant à l'écran de paiement. */
  visit: string;
  /** Parcours pressé : une seule suggestion dans toute la commande. */
  singleSuggestion: boolean;
  suggestionUsed: boolean;
  catalog: Catalog;
  cart: readonly OrderLine[];
  filters: DietaryFilters;
}

export interface OfferStep {
  view: OfferView;
  /** L'offre prend la place de la suggestion habituelle : jamais les deux. */
  replacesSuggestion: boolean;
}

function offerView(input: OfferStepInput): OfferView {
  const { state, visit, catalog, cart, filters } = input;
  const offerCart = { offer: OFFERS.duo, catalog, cart, filters };
  if (state.answer === 'declined') return { status: 'hidden' };
  if (state.answer === 'accepted') {
    // L'accord du client reste acquis, même si la détection ne le dit plus accompagné
    const missing = missingUnits(offerCart);
    if (isComplete(missing)) return { status: 'applied' };
    const hasExcludedLine = countedLines(offerCart).length < cart.length;
    return { status: 'incomplete', missing, hasExcludedLine };
  }
  const ignoredEarlier = state.seenVisit !== null && state.seenVisit !== visit;
  const slotTaken = input.singleSuggestion && input.suggestionUsed;
  if (!input.offerId || ignoredEarlier || slotTaken || !isReachable(offerCart)) {
    return { status: 'hidden' };
  }
  return { status: 'proposed' };
}

export function offerStep(input: OfferStepInput): OfferStep {
  const view = offerView(input);
  const { seenVisit } = input.state;
  const shownHere = seenVisit === input.visit;
  return {
    view,
    replacesSuggestion:
      view.status !== 'hidden' || shownHere || (input.singleSuggestion && seenVisit !== null),
  };
}
