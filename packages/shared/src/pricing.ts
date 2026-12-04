import {
  OFFERS,
  isBundleKind,
  type Offer,
  type OfferId,
  type OfferSlot,
  type PricingProduct,
} from './catalog';
import type { OrderLineInput, Totals } from './order';

/** Supplément de la portion XL (centimes). */
export const XL_SURCHARGE_CENTS = 200;

export type ProductIndex = ReadonlyMap<string, PricingProduct>;

export class UnknownProductError extends Error {
  constructor(public readonly productId: string) {
    super(`Produit inconnu : ${productId}`);
    this.name = 'UnknownProductError';
  }
}

export function indexProducts(products: readonly PricingProduct[]): ProductIndex {
  return new Map(products.map((product) => [product.id, product]));
}

export function findUnavailableProducts(ids: readonly string[], products: ProductIndex): string[] {
  const visited = new Set<string>();
  const unavailable: string[] = [];
  function visit(id: string): void {
    if (visited.has(id)) return;
    visited.add(id);
    const product = products.get(id);
    if (product) product.compositionItems.forEach(({ productId }) => visit(productId));
    else unavailable.push(id);
  }
  ids.forEach(visit);
  return unavailable;
}

function requireProduct(products: ProductIndex, productId: string): PricingProduct {
  const product = products.get(productId);
  if (!product) throw new UnknownProductError(productId);
  return product;
}

/** Prix d'UNE unité de la ligne (produit de base, XL, options). */
export function unitPriceCents(line: OrderLineInput, products: ProductIndex): number {
  const base = requireProduct(products, line.productId);
  const xl = line.extraXl ? XL_SURCHARGE_CENTS : 0;
  const options = line.options.reduce(
    (sum, option) => sum + requireProduct(products, option.productId).priceCents * option.quantity,
    0,
  );
  return base.priceCents + xl + options;
}

interface Nutrition {
  kcal: number;
  proteinG: number;
}

function productNutrition(
  product: PricingProduct,
  extraXl: boolean,
  products: ProductIndex,
): Nutrition {
  if (isBundleKind(product.kind)) {
    return product.compositionItems.reduce<Nutrition>(
      (acc, item) => {
        const part = productNutrition(requireProduct(products, item.productId), false, products);
        return {
          kcal: acc.kcal + part.kcal * item.quantity,
          proteinG: acc.proteinG + part.proteinG * item.quantity,
        };
      },
      { kcal: 0, proteinG: 0 },
    );
  }
  if (extraXl && product.xlKcal !== null && product.xlProteinG !== null) {
    return { kcal: product.xlKcal, proteinG: product.xlProteinG };
  }
  return { kcal: product.kcal, proteinG: product.proteinG };
}

export function unitNutrition(line: OrderLineInput, products: ProductIndex): Nutrition {
  const base = productNutrition(requireProduct(products, line.productId), line.extraXl, products);
  return line.options.reduce((acc, option) => {
    const part = productNutrition(requireProduct(products, option.productId), false, products);
    return {
      kcal: acc.kcal + part.kcal * option.quantity,
      proteinG: acc.proteinG + part.proteinG * option.quantity,
    };
  }, base);
}

/** Prix de chaque unité du panier qui peut occuper un emplacement. */
function slotUnitPrices(
  lines: readonly OrderLineInput[],
  products: ProductIndex,
  slot: OfferSlot,
): number[] {
  return lines.flatMap((line) =>
    slot.kinds.includes(requireProduct(products, line.productId).kind)
      ? Array<number>(line.quantity).fill(unitPriceCents(line, products))
      : [],
  );
}

/** Unités manquantes par emplacement : tout à zéro quand le panier remplit l'offre. */
export function missingOfferUnits(
  lines: readonly OrderLineInput[],
  products: ProductIndex,
  offer: Offer,
): Record<OfferSlot['id'], number> {
  const missing: Record<OfferSlot['id'], number> = { main: 0, drink: 0 };
  for (const slot of offer.slots) {
    missing[slot.id] = Math.max(0, slot.quantity - slotUnitPrices(lines, products, slot).length);
  }
  return missing;
}

/**
 * Remise appliquée une seule fois par commande, sur les unités les plus chères de chaque
 * emplacement (le plus favorable au client). Arrondi unique, au centime le plus proche.
 */
export function offerDiscountCents(
  lines: readonly OrderLineInput[],
  products: ProductIndex,
  offer: Offer,
): number {
  let discountedBaseCents = 0;
  for (const slot of offer.slots) {
    const prices = slotUnitPrices(lines, products, slot).sort((a, b) => b - a);
    if (prices.length < slot.quantity) return 0;
    discountedBaseCents += prices.slice(0, slot.quantity).reduce((sum, price) => sum + price, 0);
  }
  return Math.round((discountedBaseCents * offer.discountPercent) / 100);
}

/** Totaux d'une commande, remise de l'offre acceptée comprise : calcul commun à l'API et au web. */
export function computeOrderTotals(
  lines: readonly OrderLineInput[],
  products: ProductIndex,
  offerId?: OfferId | null,
): Totals {
  const totals = computeTotals(lines, products);
  const discountCents = offerId ? offerDiscountCents(lines, products, OFFERS[offerId]) : 0;
  return discountCents > 0
    ? { ...totals, totalCents: totals.totalCents - discountCents, discountCents }
    : totals;
}

export function computeTotals(lines: readonly OrderLineInput[], products: ProductIndex): Totals {
  return lines.reduce<Totals>(
    (acc, line) => {
      const nutrition = unitNutrition(line, products);
      return {
        totalCents: acc.totalCents + unitPriceCents(line, products) * line.quantity,
        kcal: acc.kcal + nutrition.kcal * line.quantity,
        proteinG: acc.proteinG + nutrition.proteinG * line.quantity,
      };
    },
    { totalCents: 0, kcal: 0, proteinG: 0 },
  );
}
