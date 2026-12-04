import type { Locale } from './locale';

export const PRODUCT_KINDS = [
  'pasta',
  'sauce',
  'topping',
  'extra',
  'drink',
  'dessert',
  'composition',
  'formula',
] as const;
export type ProductKind = (typeof PRODUCT_KINDS)[number];

/**
 * Produits faits d'autres produits : composition populaire (une assiette) et formule
 * (une composition, une boisson et un dessert à prix réduit). Leur nutrition, leurs
 * allergènes et leurs régimes se déduisent de leurs éléments.
 */
export function isBundleKind(kind: ProductKind): kind is 'composition' | 'formula' {
  return kind === 'composition' || kind === 'formula';
}

export const OFFER_IDS = ['duo'] as const;
export type OfferId = (typeof OFFER_IDS)[number];

/** Emplacement d'une offre : nombre d'unités attendues et types de produits de base acceptés. */
export interface OfferSlot {
  id: 'main' | 'drink';
  kinds: readonly ProductKind[];
  quantity: number;
}

export interface Offer {
  id: OfferId;
  discountPercent: number;
  slots: readonly OfferSlot[];
}

/** Un « plat » est une assiette composée (ligne de pâtes) ou une composition populaire. */
export const OFFERS: Readonly<Record<OfferId, Offer>> = {
  duo: {
    id: 'duo',
    discountPercent: 10,
    slots: [
      { id: 'main', kinds: ['pasta', 'composition'], quantity: 2 },
      { id: 'drink', kinds: ['drink'], quantity: 2 },
    ],
  },
};

export const ALLERGEN_CODES = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soy',
  'milk',
  'tree-nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
] as const;
export const ALLERGEN_STATUSES = ['declared', 'unknown'] as const;
export const ALLERGEN_PRESENCES = ['contains', 'may-contain'] as const;
export const UNCERTIFIED_DIET_CODES = [
  'vegetarian',
  'vegan',
  'pork-free',
  'meat',
  'poultry',
] as const;

export interface ProductAllergen {
  code: (typeof ALLERGEN_CODES)[number];
  presence: (typeof ALLERGEN_PRESENCES)[number];
}

export interface AllergenDeclaration {
  allergenStatus: (typeof ALLERGEN_STATUSES)[number];
  allergens: ProductAllergen[];
}

export type DietTag =
  { code: (typeof UNCERTIFIED_DIET_CODES)[number] } | { code: 'halal'; certification: string };

export interface ProductDietaryData extends AllergenDeclaration {
  dietTags: DietTag[];
}

/** Élément d'une composition populaire ou d'une formule : produit et quantité. */
export interface CompositionItem {
  productId: string;
  quantity: number;
}

/** Produit localisé tel qu'exposé par l'API (une ligne de table + libellés dans la langue demandée). */
export interface ProductDto extends ProductDietaryData {
  id: string;
  kind: ProductKind;
  categoryId: string | null;
  name: string;
  description: string;
  priceCents: number;
  kcal: number;
  proteinG: number;
  /** Valeurs nutritionnelles de la portion XL (pâtes uniquement). */
  xlKcal: number | null;
  xlProteinG: number | null;
  /** « Sucres lents » : pâtes complètes. */
  isSlowCarb: boolean;
  sortOrder: number;
  /** Renseigné uniquement pour les compositions populaires et les formules. */
  compositionItems: CompositionItem[];
}

export interface CategoryDto {
  id: string;
  name: string;
  sortOrder: number;
}

/** Sous-ensemble d'un produit nécessaire au calcul des prix et de la nutrition. */
export type PricingProduct = Pick<
  ProductDto,
  'id' | 'kind' | 'priceCents' | 'kcal' | 'proteinG' | 'xlKcal' | 'xlProteinG' | 'compositionItems'
>;

export type TranslatedText = { locale: Locale; name: string; description: string };
