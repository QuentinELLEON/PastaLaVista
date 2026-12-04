import { describe, expect, it } from 'vitest';
import { detectPartyFromCart } from './cartParty';

describe('groupe déduit du panier (L33)', () => {
  const thresholds = { enterDishes: 2, exitDishes: 1 };

  it('un plat ne dit rien, deux plats laissent penser à un groupe', () => {
    expect(detectPartyFromCart(0, 'unknown', thresholds)).toBe('unknown');
    expect(detectPartyFromCart(1, 'unknown', thresholds)).toBe('unknown');
    expect(detectPartyFromCart(2, 'unknown', thresholds)).toBe('accompanied');
  });

  it('redevient inconnu quand le panier redescend au seuil de sortie', () => {
    expect(detectPartyFromCart(2, 'accompanied', thresholds)).toBe('accompanied');
    expect(detectPartyFromCart(1, 'accompanied', thresholds)).toBe('unknown');
  });

  it('applique des seuils distincts sans osciller entre eux', () => {
    const wide = { enterDishes: 3, exitDishes: 1 };
    expect(detectPartyFromCart(2, 'unknown', wide)).toBe('unknown');
    expect(detectPartyFromCart(3, 'unknown', wide)).toBe('accompanied');
    expect(detectPartyFromCart(2, 'accompanied', wide)).toBe('accompanied');
    expect(detectPartyFromCart(1, 'accompanied', wide)).toBe('unknown');
  });

  it('ne conclut jamais « seul » d’après le panier', () => {
    expect(detectPartyFromCart(1, 'alone', thresholds)).toBe('unknown');
  });
});
