import {
  PLATE_STEPS,
  XL_SURCHARGE_CENTS,
  computeTotals,
  findUnavailableProducts,
  plateProductIds,
  type OrderLine,
  type OrderLineOption,
  type PlateDraft,
  type Totals,
} from '@pastalavista/shared';
import type { Catalog } from '../catalog/catalog';

export { PLATE_STEPS };
export type { ComposeStep, PlateDraft } from '@pastalavista/shared';
export type PlateStep = (typeof PLATE_STEPS)[number];

export const EMPTY_PLATE: PlateDraft = {
  pastaId: null,
  extraXl: false,
  sauceId: null,
  toppings: {},
  extras: {},
};

export function isPlateComplete(plate: PlateDraft): boolean {
  return plate.pastaId !== null && plate.sauceId !== null;
}

export function unavailablePlateProducts(plate: PlateDraft, catalog: Catalog): string[] {
  return findUnavailableProducts(plateProductIds(plate), catalog.index);
}

export function removeUnavailablePlateProducts(plate: PlateDraft, catalog: Catalog): PlateDraft {
  const { pastaId, sauceId, toppings, extras } = plate;
  const isAvailable = (id: string | null) => id !== null && catalog.byId.has(id);
  const availableOptions = (options: Record<string, number>) =>
    Object.fromEntries(Object.entries(options).filter(([id]) => isAvailable(id)));
  return {
    ...plate,
    pastaId: isAvailable(pastaId) ? pastaId : null,
    sauceId: isAvailable(sauceId) ? sauceId : null,
    toppings: availableOptions(toppings),
    extras: availableOptions(extras),
  };
}

function toOptions(quantities: Record<string, number>): OrderLineOption[] {
  return Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([productId, quantity]) => ({ productId, quantity }));
}

export function plateToLine(plate: PlateDraft, lineId: string): OrderLine | null {
  if (plate.pastaId === null || plate.sauceId === null) return null;
  return {
    id: lineId,
    productId: plate.pastaId,
    quantity: 1,
    extraXl: plate.extraXl,
    options: [
      { productId: plate.sauceId, quantity: 1 },
      ...toOptions(plate.toppings),
      ...toOptions(plate.extras),
    ],
  };
}

/** Totaux (prix, kcal, protéines) de l'assiette en cours, vides tant qu'il manque des pâtes. */
export function plateTotals(plate: PlateDraft, catalog: Catalog): Totals {
  if (unavailablePlateProducts(plate, catalog).length > 0) {
    return { totalCents: 0, kcal: 0, proteinG: 0 };
  }
  if (plate.pastaId === null) return { totalCents: 0, kcal: 0, proteinG: 0 };
  const partial: OrderLine = {
    id: 'preview',
    productId: plate.pastaId,
    quantity: 1,
    extraXl: plate.extraXl,
    options: [
      ...(plate.sauceId ? [{ productId: plate.sauceId, quantity: 1 }] : []),
      ...toOptions(plate.toppings),
      ...toOptions(plate.extras),
    ],
  };
  return computeTotals([partial], catalog.index);
}

/** Reconstitue une assiette modifiable depuis une ligne (assiette libre ou composition populaire). */
export function lineToPlate(line: OrderLine, catalog: Catalog): PlateDraft {
  const plate: PlateDraft = { ...EMPTY_PLATE, toppings: {}, extras: {} };
  const parts: OrderLineOption[] = [{ productId: line.productId, quantity: 1 }, ...line.options];
  const base = catalog.byId.get(line.productId);
  const expanded =
    base?.kind === 'composition' ? [...base.compositionItems, ...line.options] : parts;
  if (!base && line.options.length > 0) plate.pastaId = line.productId;
  for (const part of expanded) {
    const product = catalog.byId.get(part.productId);
    if (!product) continue;
    if (product.kind === 'pasta') plate.pastaId = product.id;
    else if (product.kind === 'sauce') plate.sauceId = product.id;
    else if (product.kind === 'topping') {
      plate.toppings[product.id] = (plate.toppings[product.id] ?? 0) + part.quantity;
    } else if (product.kind === 'extra') {
      plate.extras[product.id] = (plate.extras[product.id] ?? 0) + part.quantity;
    }
  }
  plate.extraXl = line.extraXl;
  return plate;
}

export function setQuantity(
  quantities: Record<string, number>,
  productId: string,
  quantity: number,
): Record<string, number> {
  const next = { ...quantities };
  if (quantity <= 0) delete next[productId];
  else next[productId] = quantity;
  return next;
}

export interface PlateSummaryLine {
  id: string;
  label: string;
  priceCents: number;
  kcal: number;
  proteinG: number;
}

/** Détail de l'assiette en cours (une ligne par choix) pour le panier permanent. */
export function summarizePlate(plate: PlateDraft, catalog: Catalog): PlateSummaryLine[] {
  const lines: PlateSummaryLine[] = [];
  const pasta = plate.pastaId ? catalog.byId.get(plate.pastaId) : undefined;
  if (pasta) {
    lines.push({
      id: pasta.id,
      label: `${pasta.name}${plate.extraXl ? ' XL' : ''}`,
      priceCents: pasta.priceCents + (plate.extraXl ? XL_SURCHARGE_CENTS : 0),
      kcal: plate.extraXl ? (pasta.xlKcal ?? pasta.kcal) : pasta.kcal,
      proteinG: plate.extraXl ? (pasta.xlProteinG ?? pasta.proteinG) : pasta.proteinG,
    });
  }
  const sauce = plate.sauceId ? catalog.byId.get(plate.sauceId) : undefined;
  if (sauce) {
    lines.push({
      id: sauce.id,
      label: sauce.name,
      priceCents: sauce.priceCents,
      kcal: sauce.kcal,
      proteinG: sauce.proteinG,
    });
  }
  for (const quantities of [plate.toppings, plate.extras]) {
    for (const [productId, quantity] of Object.entries(quantities)) {
      const product = catalog.byId.get(productId);
      if (!product) continue;
      lines.push({
        id: productId,
        label: quantity > 1 ? `${product.name} × ${quantity}` : product.name,
        priceCents: product.priceCents * quantity,
        kcal: product.kcal * quantity,
        proteinG: product.proteinG * quantity,
      });
    }
  }
  return lines;
}
