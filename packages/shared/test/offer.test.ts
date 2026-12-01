import { describe, expect, it } from 'vitest';
import {
  OFFERS,
  computeOrderTotals,
  indexProducts,
  missingOfferUnits,
  offerDiscountCents,
  type OrderLineInput,
  type PricingProduct,
} from '../src';

const product = (id: string, kind: PricingProduct['kind'], priceCents: number): PricingProduct => ({
  id,
  kind,
  priceCents,
  kcal: 0,
  proteinG: 0,
  xlKcal: null,
  xlProteinG: null,
  compositionItems: [],
});

const products = indexProducts([
  product('classique', 'composition', 950),
  product('veggie', 'composition', 1000),
  product('penne', 'pasta', 850),
  product('parmesan', 'extra', 50),
  product('eau', 'drink', 150),
  product('jus', 'drink', 200),
  product('impair', 'drink', 155),
  product('tiramisu', 'dessert', 400),
]);

const line = (productId: string, quantity = 1): OrderLineInput => ({
  productId,
  quantity,
  extraXl: false,
  options: [],
});

const duoCart = [line('classique'), line('veggie'), line('eau'), line('jus')];

describe('offre duo : 2 plats et 2 boissons à −10 %', () => {
  it('23,00 € deviennent 20,70 € quand l’offre est acceptée', () => {
    expect(computeOrderTotals(duoCart, products, 'duo')).toMatchObject({
      totalCents: 2070,
      discountCents: 230,
    });
  });

  it('un panier éligible sans offre acceptée paie le prix plein', () => {
    for (const offerId of [undefined, null]) {
      const totals = computeOrderTotals(duoCart, products, offerId);
      expect(totals.totalCents).toBe(2300);
      expect(totals).not.toHaveProperty('discountCents');
    }
  });

  it('compte les quantités et ne remise que les deux plats et les deux boissons les plus chers', () => {
    const cart = [line('penne', 3), line('veggie'), line('eau', 2), line('jus'), line('tiramisu')];
    // Remisés : 10,00 + 8,50 + 2,00 + 1,50 = 22,00 €
    expect(offerDiscountCents(cart, products, OFFERS.duo)).toBe(220);
  });

  it('inclut le supplément XL et les options du plat remisé', () => {
    const xl: OrderLineInput = {
      productId: 'penne',
      quantity: 2,
      extraXl: true,
      options: [{ productId: 'parmesan', quantity: 1 }],
    };
    // 2 × (8,50 + 2,00 + 0,50) + 2 × 1,50 = 25,00 €
    expect(offerDiscountCents([xl, line('eau', 2)], products, OFFERS.duo)).toBe(250);
  });

  it('arrondit une seule fois, au centime le plus proche', () => {
    // 9,50 + 9,50 + 1,55 + 1,50 = 22,05 € ; 10 % = 220,5 centimes
    const cart = [line('classique', 2), line('impair'), line('eau')];
    expect(offerDiscountCents(cart, products, OFFERS.duo)).toBe(221);
  });

  it('ne remise rien dès qu’un article manque, et indique ce qui manque', () => {
    const afterRemoval = duoCart.slice(0, 3);
    expect(computeOrderTotals(afterRemoval, products, 'duo').totalCents).toBe(2100);
    expect(missingOfferUnits(afterRemoval, products, OFFERS.duo)).toEqual({ main: 0, drink: 1 });
    expect(missingOfferUnits([], products, OFFERS.duo)).toEqual({ main: 2, drink: 2 });
    expect(missingOfferUnits(duoCart, products, OFFERS.duo)).toEqual({ main: 0, drink: 0 });
  });

  it('un dessert ne compte ni comme plat ni comme boisson', () => {
    const cart = [line('veggie'), line('tiramisu'), line('eau', 2)];
    expect(offerDiscountCents(cart, products, OFFERS.duo)).toBe(0);
  });
});
