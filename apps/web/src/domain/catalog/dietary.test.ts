import { describe, expect, it } from 'vitest';
import type { ProductDto } from '@pastalavista/shared';
import { PRODUCTS } from '../../../test/catalogFixture';
import { choosesGlutenFreeRecipe, dietaryIssue, isGlutenFreeRecipe, productLine } from './dietary';

const products = new Map(PRODUCTS.map((product) => [product.id, product]));
const withoutGluten = { avoidedAllergens: ['gluten'], diets: [] } as const;
const vegetarian = { avoidedAllergens: [], diets: ['vegetarian'] } as const;

function declare(id: string, patch: Partial<ProductDto>): ProductDto {
  return { ...products.get(id)!, allergenStatus: 'declared', ...patch };
}

describe('filtres alimentaires explicites', () => {
  const penne = declare('pasta-penne', { allergens: [{ code: 'gluten', presence: 'contains' }] });
  const sauce = declare('sauce-tomate', {
    allergens: [{ code: 'gluten', presence: 'may-contain' }],
  });
  const catalog = new Map([...products, [penne.id, penne], [sauce.id, sauce]]);

  it('distingue ingrédient, traces et données manquantes, y compris dans une composition', () => {
    expect(dietaryIssue(productLine(penne.id), catalog, withoutGluten)).toBe('contains');
    expect(dietaryIssue(productLine(sauce.id), catalog, withoutGluten)).toBe('may-contain');
    expect(dietaryIssue(productLine('top-oeuf'), catalog, withoutGluten)).toBe('unknown');
    expect(dietaryIssue(productLine('comp-classique'), catalog, withoutGluten)).toBe('contains');
    expect(
      dietaryIssue(
        { productId: sauce.id, options: [{ productId: penne.id, quantity: 1 }] },
        catalog,
        withoutGluten,
      ),
    ).toBe('contains');
  });

  it('contrôle aussi les options et n’étend pas la certification halal aux recettes', () => {
    const halal = { avoidedAllergens: [], diets: ['halal'] } as const;
    const tagged = new Map(catalog);
    for (const product of [penne, sauce]) {
      tagged.set(product.id, {
        ...product,
        dietTags: [{ code: 'vegetarian' }, { code: 'halal', certification: 'Démo' }],
      });
    }
    expect(dietaryIssue(productLine('comp-classique'), tagged, vegetarian)).toBeNull();
    expect(dietaryIssue(productLine('comp-classique'), tagged, halal)).toBe('diet');
    expect(
      dietaryIssue(
        { productId: 'comp-classique', options: [{ productId: 'top-poulet', quantity: 1 }] },
        tagged,
        vegetarian,
      ),
    ).toBe('diet');
  });
});

describe('filtres alimentaires sur les desserts (L31)', () => {
  const dessert = (id: string, patch: Partial<ProductDto>): ProductDto => ({
    ...products.get('drink-eau')!,
    id,
    kind: 'dessert',
    categoryId: 'cat-desserts',
    allergenStatus: 'declared',
    ...patch,
  });
  const tiramisu = dessert('dessert-tiramisu', {
    allergens: [
      { code: 'gluten', presence: 'contains' },
      { code: 'milk', presence: 'contains' },
    ],
    dietTags: [{ code: 'vegetarian' }],
  });
  const pannaCotta = dessert('dessert-panna-cotta', {
    allergens: [{ code: 'milk', presence: 'contains' }],
    dietTags: [],
  });
  const catalog = new Map([...products, [tiramisu.id, tiramisu], [pannaCotta.id, pannaCotta]]);

  it('signale un dessert qui contient un allergène évité', () => {
    const withoutMilk = { avoidedAllergens: ['milk'], diets: [] } as const;
    expect(dietaryIssue(productLine(tiramisu.id), catalog, withoutGluten)).toBe('contains');
    expect(dietaryIssue(productLine(pannaCotta.id), catalog, withoutMilk)).toBe('contains');
    expect(dietaryIssue(productLine(pannaCotta.id), catalog, withoutGluten)).toBeNull();
  });

  it('signale un dessert sans étiquette végétarienne (gélatine)', () => {
    expect(dietaryIssue(productLine(tiramisu.id), catalog, vegetarian)).toBeNull();
    expect(dietaryIssue(productLine(pannaCotta.id), catalog, vegetarian)).toBe('diet');
  });
});

describe('filtres alimentaires sur les formules (Menus)', () => {
  const penne = declare('pasta-penne', { allergens: [{ code: 'gluten', presence: 'contains' }] });
  const sauce = declare('sauce-tomate', { allergens: [] });
  const water = declare('drink-eau', { allergens: [] });
  const pannaCotta = declare('drink-eau', {
    id: 'dessert-panna-cotta',
    kind: 'dessert',
    allergens: [{ code: 'milk', presence: 'contains' }],
  });
  const formula = declare('comp-classique', {
    id: 'menu-classique',
    kind: 'formula',
    compositionItems: [
      { productId: 'comp-classique', quantity: 1 },
      { productId: water.id, quantity: 1 },
      { productId: pannaCotta.id, quantity: 1 },
    ],
  });
  const catalog = new Map([
    ...products,
    ...[penne, sauce, water, pannaCotta, formula].map((p) => [p.id, p] as const),
  ]);

  it('signale un allergène du plat comme du dessert de la formule', () => {
    const withoutMilk = { avoidedAllergens: ['milk'], diets: [] } as const;
    expect(dietaryIssue(productLine(formula.id), catalog, withoutGluten)).toBe('contains');
    expect(dietaryIssue(productLine(formula.id), catalog, withoutMilk)).toBe('contains');
  });

  it('n’est végétarienne que si chacun de ses éléments l’est', () => {
    expect(dietaryIssue(productLine(formula.id), catalog, vegetarian)).toBe('diet');
  });
});

describe('pâtes sans gluten choisies (L32)', () => {
  const penne: ProductDto = {
    ...PRODUCTS.find((product) => product.id === 'pasta-penne')!,
    allergens: [{ code: 'gluten', presence: 'contains' }],
  };
  const glutenFree: ProductDto = {
    ...penne,
    id: 'pasta-gluten-free',
    allergens: [{ code: 'gluten', presence: 'may-contain' }],
  };
  const products = new Map([penne, glutenFree].map((product) => [product.id, product]));

  it('reconnaît des pâtes sans ingrédient contenant du gluten, traces comprises', () => {
    expect(isGlutenFreeRecipe(glutenFree)).toBe(true);
    expect(isGlutenFreeRecipe(products.get('pasta-penne'))).toBe(false);
    expect(isGlutenFreeRecipe(undefined)).toBe(false);
  });

  it('cherche dans l’assiette en cours et le panier', () => {
    expect(choosesGlutenFreeRecipe([null, 'pasta-penne'], products)).toBe(false);
    expect(choosesGlutenFreeRecipe([null, 'pasta-gluten-free'], products)).toBe(true);
    expect(choosesGlutenFreeRecipe(['pasta-gluten-free'], products)).toBe(true);
  });
});
