import type { OrderLine, PastOrderDto } from '@pastalavista/shared';

export interface RankedDish {
  line: OrderLine;
  /** Nombre de commandes passées qui contiennent ce plat. */
  orderCount: number;
}

/** Identité d'un plat : produit, portion XL et options, quels que soient l'ordre et la quantité. */
function dishKey(line: OrderLine): string {
  const options = line.options
    .map((option) => `${option.productId}x${option.quantity}`)
    .sort()
    .join('+');
  return `${line.productId}|${line.extraXl}|${options}`;
}

/**
 * Plats classés du plus au moins commandé. `orders` va de la plus récente à la plus ancienne :
 * à égalité, le plat commandé le plus récemment passe devant.
 */
export function rankDishes(orders: readonly PastOrderDto[]): RankedDish[] {
  const ranking = new Map<string, RankedDish>();
  for (const order of orders) {
    const distinct = new Map(order.lines.map((line) => [dishKey(line), line]));
    for (const [key, line] of distinct) {
      const entry = ranking.get(key);
      if (entry) entry.orderCount += 1;
      else ranking.set(key, { line, orderCount: 1 });
    }
  }
  return [...ranking.values()].sort((a, b) => b.orderCount - a.orderCount);
}
