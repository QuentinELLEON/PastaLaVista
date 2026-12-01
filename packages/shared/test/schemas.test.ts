import { describe, expect, it } from 'vitest';
import { createDraftSchema, updateDraftSchema } from '../src/schemas';

const empty = { mode: 'dine-in', locale: 'fr', lines: [] };
const plate = { pastaId: 'pasta-penne', extraXl: true, sauceId: null, toppings: {}, extras: {} };

describe('brouillon de commande', () => {
  it('accepte une assiette seule sur un brouillon à créer ou à modifier', () => {
    const payload = { ...empty, plateInProgress: { step: 'sauce', plate } };
    expect(createDraftSchema.parse({ ...payload, origin: 'smartphone' })).toMatchObject(payload);
    expect(updateDraftSchema.parse(payload)).toEqual(payload);
  });

  it('refuse un brouillon vide, une assiette vide, une étape et une quantité invalides', () => {
    expect(createDraftSchema.safeParse({ ...empty, origin: 'smartphone' }).success).toBe(false);
    expect(updateDraftSchema.safeParse({ ...empty, plateInProgress: null }).success).toBe(false);
    const withPlate = (step: string, fields = {}) =>
      updateDraftSchema.safeParse({
        ...empty,
        plateInProgress: { step, plate: { ...plate, ...fields } },
      });
    expect(withPlate('payment').success).toBe(false);
    expect(withPlate('pasta', { pastaId: null, extraXl: false }).success).toBe(false);
    expect(withPlate('toppings', { toppings: { 'top-poulet': 0 } }).success).toBe(false);
  });
});
