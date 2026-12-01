import { cartTotals } from '../../domain/cart/cart';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { activeOfferId } from '../../suggestion/offer';

/** Total du panier tel que l'API le calculera : l'offre n'est comptée que si elle est active. */
export function useOrderTotals() {
  const { state } = useSession();
  const catalog = useCatalog();
  const offerId = activeOfferId(state.duoOffer, catalog, state.cart, state.dietaryFilters);
  return { offerId, totals: cartTotals(state.cart, catalog, offerId) };
}
