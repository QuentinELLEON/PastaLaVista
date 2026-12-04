import { describe, expect, it } from 'vitest';
import {
  computeAllergens,
  productDietaryDataSchema,
  type AllergenDeclaration,
  type ProductDto,
} from '../src';

type Entry = Pick<ProductDto, 'kind' | 'compositionItems' | keyof AllergenDeclaration>;
const products = new Map<string, Entry>([
  [
    'pasta',
    {
      kind: 'pasta',
      compositionItems: [],
      allergenStatus: 'declared',
      allergens: [
        { code: 'gluten', presence: 'contains' },
        { code: 'eggs', presence: 'may-contain' },
      ],
    },
  ],
  [
    'egg',
    {
      kind: 'topping',
      compositionItems: [],
      allergenStatus: 'declared',
      allergens: [{ code: 'eggs', presence: 'contains' }],
    },
  ],
  ['unknown', { kind: 'sauce', compositionItems: [], allergenStatus: 'unknown', allergens: [] }],
  [
    'composition',
    {
      kind: 'composition',
      compositionItems: [
        { productId: 'pasta', quantity: 1 },
        { productId: 'egg', quantity: 2 },
      ],
      allergenStatus: 'unknown',
      allergens: [],
    },
  ],
  [
    'dessert',
    {
      kind: 'dessert',
      compositionItems: [],
      allergenStatus: 'declared',
      allergens: [{ code: 'milk', presence: 'contains' }],
    },
  ],
  [
    'formula',
    {
      kind: 'formula',
      compositionItems: [
        { productId: 'composition', quantity: 1 },
        { productId: 'dessert', quantity: 1 },
      ],
      allergenStatus: 'unknown',
      allergens: [],
    },
  ],
]);

describe('cumul des allergènes', () => {
  it.each([
    { productId: 'composition', options: [] },
    { productId: 'pasta', options: [{ productId: 'egg', quantity: 1 }] },
  ])('cumule et privilégie « contient » pour $productId', (line) => {
    expect(computeAllergens(line, products)).toEqual({
      allergenStatus: 'declared',
      allergens: [
        { code: 'gluten', presence: 'contains' },
        { code: 'eggs', presence: 'contains' },
      ],
    });
  });

  it('cumule le plat et le dessert d’une formule', () => {
    expect(computeAllergens({ productId: 'formula', options: [] }, products)).toEqual({
      allergenStatus: 'declared',
      allergens: [
        { code: 'gluten', presence: 'contains' },
        { code: 'eggs', presence: 'contains' },
        { code: 'milk', presence: 'contains' },
      ],
    });
  });

  it.each(['unknown', 'missing'])('garde les présences connues malgré %s', (productId) => {
    expect(
      computeAllergens({ productId: 'pasta', options: [{ productId, quantity: 1 }] }, products),
    ).toEqual({ allergenStatus: 'unknown', allergens: products.get('pasta')?.allergens });
  });

  it('propague une déclaration inconnue depuis un ingrédient de composition', () => {
    const catalog = new Map(products);
    catalog.set('composition', {
      kind: 'composition',
      allergenStatus: 'unknown',
      allergens: [],
      compositionItems: [
        { productId: 'pasta', quantity: 1 },
        { productId: 'unknown', quantity: 1 },
      ],
    });
    expect(computeAllergens({ productId: 'composition', options: [] }, catalog)).toEqual({
      allergenStatus: 'unknown',
      allergens: products.get('pasta')?.allergens,
    });
  });
});

describe('étiquettes de régime', () => {
  it.each([undefined, '', '  '])(
    'exige une certification halal renseignée (%s)',
    (certification) => {
      const result = productDietaryDataSchema.safeParse({
        allergenStatus: 'unknown',
        allergens: [],
        dietTags: [{ code: 'halal', certification }],
      });
      expect(result.success).toBe(false);
    },
  );
});
