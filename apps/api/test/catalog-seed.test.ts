import { LOCALES } from '@pastalavista/shared';
import { describe, expect, it } from 'vitest';
import { PRODUCT_SEED } from '../src/infrastructure/seed/catalog.seed';

const DESSERT_PRICE_RANGE_CENTS = { min: 300, max: 450 };

describe('catalogue fictif : desserts (L31)', () => {
  const desserts = PRODUCT_SEED.filter((product) => product.kind === 'dessert');

  it('remplit la catégorie Desserts', () => {
    expect(desserts.length).toBeGreaterThanOrEqual(4);
    expect(desserts.every((dessert) => dessert.categoryId === 'cat-desserts')).toBe(true);
  });

  it('donne à chaque dessert un nom et une description dans les trois langues', () => {
    for (const dessert of desserts) {
      expect(dessert.translations.map(({ locale }) => locale).sort()).toEqual([...LOCALES].sort());
      for (const { name, description } of dessert.translations) {
        expect(name.trim()).not.toBe('');
        expect(description.trim()).not.toBe('');
      }
    }
  });

  it('déclare les allergènes de chaque dessert, avec un prix et des valeurs plausibles', () => {
    for (const dessert of desserts) {
      expect(dessert.allergenStatus).toBe('declared');
      expect(dessert.allergens.length).toBeGreaterThan(0);
      expect(dessert.priceCents).toBeGreaterThanOrEqual(DESSERT_PRICE_RANGE_CENTS.min);
      expect(dessert.priceCents).toBeLessThanOrEqual(DESSERT_PRICE_RANGE_CENTS.max);
      expect(dessert.kcal).toBeGreaterThan(0);
      expect(dessert.proteinG * 4).toBeLessThan(dessert.kcal);
    }
  });

  it('prévoit un dessert riche en protéines et un dessert à partager', () => {
    const richest = Math.max(...desserts.map((dessert) => dessert.proteinG));
    expect(desserts.find((dessert) => dessert.proteinG === richest)?.id).toBe(
      'dessert-yaourt-grec',
    );
    expect(desserts.some((dessert) => dessert.id === 'dessert-cannoli')).toBe(true);
  });
});
