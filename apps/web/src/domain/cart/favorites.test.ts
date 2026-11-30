import { describe, expect, it } from 'vitest';
import type { OrderLine, PastOrderDto } from '@pastalavista/shared';
import { rankDishes } from './favorites';

const line = (productId: string, optionIds: string[] = []): OrderLine => ({
  id: `line-${productId}`,
  productId,
  quantity: 1,
  extraXl: false,
  options: optionIds.map((id) => ({ productId: id, quantity: 1 })),
});

const order = (day: number, ...lines: OrderLine[]): PastOrderDto => ({
  id: `order-${day}`,
  createdAt: `2026-11-${String(day).padStart(2, '0')}T12:00:00.000Z`,
  lines,
});

describe('rankDishes', () => {
  it('classe par nombre de commandes, quel que soit l’ordre des options', () => {
    const ranking = rankDishes([
      order(11, line('comp-proteinee')),
      order(10, line('pasta-penne', ['sauce-bolognaise', 'extra-parmesan'])),
      order(9, line('pasta-penne', ['extra-parmesan', 'sauce-bolognaise'])),
    ]);
    expect(ranking.map((dish) => [dish.line.productId, dish.orderCount])).toEqual([
      ['pasta-penne', 2],
      ['comp-proteinee', 1],
    ]);
  });

  it('à égalité, le plat le plus récent passe devant', () => {
    const ranking = rankDishes([order(11, line('comp-veggie')), order(4, line('comp-classique'))]);
    expect(ranking.map((dish) => dish.line.productId)).toEqual(['comp-veggie', 'comp-classique']);
  });

  it('compte une seule fois un plat présent deux fois dans la même commande', () => {
    const [dish] = rankDishes([order(11, line('comp-veggie'), line('comp-veggie'))]);
    expect(dish?.orderCount).toBe(1);
  });

  it('sans historique, la liste est vide', () => {
    expect(rankDishes([])).toEqual([]);
  });
});
