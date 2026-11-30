import { defaultFacet, facet } from '../facets/facet';
import type { Facet, Identity } from '../facets/types';

/** L'identité ne vient que du compte : sans connexion, le client est traité en invité. */
export function detectIdentity(
  customerId: string | null,
  orderCount: number,
  regularMinOrders: number,
): Facet<Identity> {
  if (customerId === null) return defaultFacet<Identity>('guest');
  const value: Identity = orderCount >= regularMinOrders ? 'regular' : 'known';
  return facet(value, 'account', ['account', `orders:${orderCount}`]);
}
