import { computeTotals, type OrderLine } from '@pastalavista/shared';
import type { Customer, Kiosk, Order, SavedPaymentMethod } from '../../domain/entities';
import { PRODUCT_SEED } from './catalog.seed';

// Clients FICTIFS. « Jérémy » est un habitué (5 commandes), « Camille » ne l'est pas (1 commande) :
// ce second profil permet de tester le seuil de reconnaissance d'un habitué.

export const JEREMY_ID = 'cust-jeremy';
export const CAMILLE_ID = 'cust-camille';

export const KIOSK_SEED: Kiosk[] = [
  { id: 'kiosk-01', label: 'Borne 1', active: true },
  { id: 'kiosk-02', label: 'Borne 2', active: true },
];

export const CUSTOMER_SEED: Customer[] = [
  {
    id: JEREMY_ID,
    displayName: 'Jérémy Martin',
    locale: 'fr',
    usualOrderId: 'order-seed-jeremy-5',
  },
  { id: CAMILLE_ID, displayName: 'Camille Durand', locale: 'fr', usualOrderId: null },
];

export const SAVED_CARD_SEED: SavedPaymentMethod[] = [
  { id: 'card-jeremy', customerId: JEREMY_ID, brand: 'Visa', last4: '4242' },
];

interface SeedDish {
  productId: string;
  optionIds: string[];
}

/** Penne bolognaise + parmesan : 8,50 + 1,00 + 0,50 = 10,00 €. */
const BOLOGNAISE: SeedDish = {
  productId: 'pasta-penne',
  optionIds: ['sauce-bolognaise', 'extra-parmesan'],
};
const CLASSIQUE: SeedDish = { productId: 'comp-classique', optionIds: [] };
const PROTEINEE: SeedDish = { productId: 'comp-proteinee', optionIds: [] };

const PRICING_INDEX = new Map(PRODUCT_SEED.map((product) => [product.id, product]));

function dishLines(orderId: string, dish: SeedDish): OrderLine[] {
  return [
    {
      id: `${orderId}-line`,
      productId: dish.productId,
      quantity: 1,
      extraXl: false,
      options: dish.optionIds.map((productId) => ({ productId, quantity: 1 })),
    },
  ];
}

function pastOrder(
  id: string,
  number: number,
  customerId: string,
  createdAt: string,
  dish: SeedDish,
): Order {
  const lines = dishLines(id, dish);
  return {
    id,
    number,
    draftId: null,
    customerId,
    mode: 'dine-in',
    locale: 'fr',
    lines,
    ...computeTotals(lines, PRICING_INDEX),
    status: 'completed',
    createdAt,
  };
}

// Cinq mercredis ; la dernière commande est « l'habituelle » de Jérémy.
const JEREMY_HISTORY: ReadonlyArray<[day: string, dish: SeedDish]> = [
  ['2026-10-14', BOLOGNAISE],
  ['2026-10-21', CLASSIQUE],
  ['2026-10-28', BOLOGNAISE],
  ['2026-11-04', PROTEINEE],
  ['2026-11-11', BOLOGNAISE],
];

export const PAST_ORDER_SEED: Order[] = [
  ...JEREMY_HISTORY.map(([day, dish], index) =>
    pastOrder(`order-seed-jeremy-${index + 1}`, index + 1, JEREMY_ID, `${day}T12:10:00.000Z`, dish),
  ),
  pastOrder(
    'order-seed-camille-1',
    JEREMY_HISTORY.length + 1,
    CAMILLE_ID,
    '2026-11-12T12:40:00.000Z',
    BOLOGNAISE,
  ),
];
