import { describe, expect, it } from 'vitest';
import type { OrderLine } from '@pastalavista/shared';
import { EMPTY_PLATE, type PlateDraft } from '../../domain/cart/plate';
import { INITIAL_SESSION, type SessionState } from '../../domain/session/session';
import { selectionChanges, type SeenChoices } from './selectionChanges';

const line = (id: string): OrderLine => ({
  id,
  productId: 'comp-classique',
  quantity: 1,
  extraXl: false,
  options: [],
});
const session = (overrides: Partial<SessionState> = {}): SessionState => ({
  ...INITIAL_SESSION,
  ...overrides,
});
const plate = (overrides: Partial<PlateDraft> = {}): PlateDraft => ({
  ...EMPTY_PLATE,
  ...overrides,
});
const changes = (before: SessionState, after: SessionState, seen: SeenChoices = new Set()) =>
  selectionChanges(before, after, seen);

describe('selectionChanges', () => {
  it('note l’ajout et le retrait d’une garniture ou d’une ligne', () => {
    const empty = session({ plate: plate({ pastaId: 'pasta-penne' }) });
    const filled = session({ plate: plate({ pastaId: 'pasta-penne', toppings: { thon: 1 } }) });
    expect(changes(empty, filled)).toEqual([{ kind: 'added', itemId: 'plate:thon' }]);
    expect(changes(filled, empty)).toEqual([{ kind: 'removed', itemId: 'plate:thon' }]);
    expect(changes(session({ cart: [line('a')] }), session({ cart: [] }))).toEqual([
      { kind: 'removed', itemId: 'line:a' },
    ]);
  });

  it('reconnaît un retour sur un choix déjà fait', () => {
    const seen: SeenChoices = new Set();
    const penne = session({ plate: plate({ pastaId: 'penne' }) });
    const spaghetti = session({ plate: plate({ pastaId: 'spaghetti' }) });
    expect(changes(penne, spaghetti, seen)).toEqual([]);
    expect(changes(spaghetti, penne, seen)).toEqual([{ kind: 'revisit', itemId: 'penne' }]);
  });

  it('terminer l’assiette ajoute la ligne sans compter de retrait', () => {
    const composing = session({
      plate: plate({ pastaId: 'penne', sauceId: 'tomate', toppings: { thon: 1 } }),
    });
    expect(changes(composing, session({ cart: [line('a')] }))).toEqual([
      { kind: 'added', itemId: 'line:a' },
    ]);
  });

  it('la fin de session et une commande reçue du téléphone ne sont pas des gestes', () => {
    const full = session({ cart: [line('a')] });
    expect(changes(full, INITIAL_SESSION)).toEqual([]);
    const received = session({
      cart: [line('b')],
      draft: { id: 'd1', code: 'PL-1', token: 't', expiresAt: '', createdAt: '' },
    });
    expect(changes(session(), received)).toEqual([]);
  });

  it('charger une assiette depuis une ligne n’ajoute rien', () => {
    const loaded = session({
      editingLineId: 'a',
      plate: plate({ pastaId: 'penne', toppings: { thon: 1 } }),
    });
    expect(changes(session(), loaded)).toEqual([]);
  });
});
