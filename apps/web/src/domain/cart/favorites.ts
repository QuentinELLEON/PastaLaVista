import {
  favoriteDishKey,
  UnknownProductError,
  type OrderLine,
  type PastOrderDto,
} from '@pastalavista/shared';
import type { Catalog } from '../catalog/catalog';
import { cartTotals, isLineAvailable } from './cart';

export interface RankedDish {
  line: OrderLine;
  /** Nombre de commandes passées qui contiennent ce plat. */
  orderCount: number;
}

export function favoriteTotals(lines: OrderLine[], catalog: Catalog) {
  if (lines.some((line) => !isLineAvailable(line, catalog))) return null;
  try {
    return cartTotals(lines, catalog);
  } catch (error) {
    if (error instanceof UnknownProductError) return null;
    throw error;
  }
}

/**
 * Plats classés du plus au moins commandé. `orders` va de la plus récente à la plus ancienne :
 * à égalité, le plat commandé le plus récemment passe devant.
 */
export function rankDishes(orders: readonly PastOrderDto[]): RankedDish[] {
  const ranking = new Map<string, RankedDish>();
  for (const order of orders) {
    const distinct = new Map(order.lines.map((line) => [favoriteDishKey(line), line]));
    for (const [key, line] of distinct) {
      const entry = ranking.get(key);
      if (entry) entry.orderCount += 1;
      else ranking.set(key, { line, orderCount: 1 });
    }
  }
  return [...ranking.values()].sort((a, b) => b.orderCount - a.orderCount);
}
