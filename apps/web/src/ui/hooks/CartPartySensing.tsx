import { useEffect } from 'react';
import { useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { countDishes } from '../../domain/cart/cart';
import { useCatalogState } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';

/** Transmet le nombre de plats du panier : le groupe s'en déduit sans rien demander (L33). */
export function CartPartySensing() {
  const { state } = useSession();
  const { catalog } = useCatalogState();
  const { observeCartDishes } = useAdaptation();
  // Tant que le catalogue charge, on ne sait pas quelles lignes sont des plats
  const dishes = catalog ? countDishes(state.cart, catalog) : 0;

  useEffect(() => observeCartDishes(dishes), [dishes, observeCartDishes]);

  return null;
}
