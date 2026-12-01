import { describe, expect, it } from 'vitest';
import type { CustomerProfileDto, OrderDraftDto, OrderLine } from '@pastalavista/shared';
import { catalog } from '../../../test/catalogFixture';
import { INITIAL_SESSION, sessionReducer, type SessionState } from './session';

const plateLine: OrderLine = {
  id: 'l1',
  productId: 'pasta-penne',
  quantity: 1,
  extraXl: false,
  options: [{ productId: 'sauce-tomate', quantity: 1 }],
};

const customer: CustomerProfileDto = {
  id: 'cust-jeremy',
  displayName: 'Jérémy Martin',
  locale: 'fr',
  orderCount: 5,
  usualOrder: null,
  recentOrders: [],
  savedCard: { brand: 'Visa', last4: '4242' },
};

const draft: OrderDraftDto = {
  id: 'd1',
  code: 'PL-4821',
  status: 'retrieved',
  origin: 'smartphone',
  mode: 'takeaway',
  locale: 'ru',
  customerId: 'cust-jeremy',
  kioskId: 'kiosk-01',
  lines: [plateLine],
  totals: { totalCents: 850, kcal: 500, proteinG: 16 },
  createdAt: '2026-11-25T12:00:00.000Z',
  updatedAt: '2026-11-25T12:00:00.000Z',
  expiresAt: '2026-11-25T12:30:00.000Z',
};

const run = (state: SessionState, ...actions: Parameters<typeof sessionReducer>[1][]) =>
  actions.reduce(sessionReducer, state);

describe('sessionReducer', () => {
  it('la commande retrouvée remplace panier, mode, langue et client (RD3)', () => {
    const next = run(INITIAL_SESSION, { type: 'receiveDraft', draft, token: 't', customer });
    expect(next).toMatchObject({
      cart: [plateLine],
      mode: 'takeaway',
      language: 'ru',
      retrievedFromPhone: true,
      customer: { id: 'cust-jeremy' },
      draft: { id: 'd1', code: 'PL-4821', token: 't' },
    });
  });

  const kioskLine: OrderLine = {
    id: 'k1',
    productId: 'sauce-tomate',
    quantity: 1,
    extraXl: false,
    options: [],
  };

  it('ajouter la commande du téléphone garde le panier de la borne sous le code du téléphone', () => {
    const next = run(
      { ...INITIAL_SESSION, cart: [kioskLine] },
      { type: 'receiveDraft', draft, token: 't', customer: null, merge: true },
    );
    expect(next.cart).toEqual([kioskLine, plateLine]);
    expect(next.draft).toMatchObject({ code: 'PL-4821', createdAt: draft.createdAt });
  });

  it('ajouter deux fois la même commande ne la compte qu’une fois', () => {
    const receive = {
      type: 'receiveDraft',
      draft,
      token: 't',
      customer: null,
      merge: true,
    } as const;
    const once = run({ ...INITIAL_SESSION, cart: [kioskLine] }, receive);
    expect(run(once, receive).cart).toEqual(once.cart);
  });

  it('une ligne identique des deux côtés voit sa quantité augmenter', () => {
    const next = run(
      { ...INITIAL_SESSION, cart: [{ ...plateLine, id: 'borne' }] },
      { type: 'receiveDraft', draft, token: 't', customer: null, merge: true },
    );
    expect(next.cart).toEqual([{ ...plateLine, id: 'borne', quantity: 2 }]);
  });

  it('finishPlate ajoute l’assiette au panier et remet la composition à zéro', () => {
    const next = run(
      INITIAL_SESSION,
      { type: 'patchPlate', patch: { pastaId: 'pasta-penne', sauceId: 'sauce-tomate' } },
      { type: 'setPlateStep', step: 'extras' },
      { type: 'finishPlate', lineId: 'new', catalog },
    );
    expect(next.cart).toHaveLength(1);
    expect(next.plate.pastaId).toBeNull();
    expect(next.plateStep).toBe('pasta');
  });

  it('modifier une ligne remplace cette ligne (et non en ajoute une)', () => {
    const start = run(
      INITIAL_SESSION,
      { type: 'addLine', line: { ...plateLine, quantity: 2 } },
      { type: 'editLine', lineId: 'l1', catalog },
    );
    expect(start.plate.pastaId).toBe('pasta-penne');
    const done = run(
      start,
      { type: 'patchPlate', patch: { extraXl: true } },
      { type: 'finishPlate', lineId: 'ignored', catalog },
    );
    expect(done.cart).toHaveLength(1);
    expect(done.cart[0]).toMatchObject({ id: 'l1', extraXl: true, quantity: 2 });
  });

  it('reprend la composition à chacune des étapes avec tous les choix', () => {
    const plate = {
      pastaId: 'pasta-penne',
      sauceId: 'sauce-tomate',
      extraXl: true,
      toppings: { 'top-poulet': 2 },
      extras: { 'extra-parmesan': 1 },
    };
    for (const step of ['pasta', 'sauce', 'toppings', 'extras', 'review'] as const) {
      const next = run(INITIAL_SESSION, {
        type: 'receiveDraft',
        draft: { ...draft, lines: [], plateInProgress: { step, plate } },
        token: 't',
        customer: null,
      });
      expect(next).toMatchObject({ cart: [], plate, plateStep: step, resumingPhonePlate: true });
    }
  });

  it('annuler la modification d’une ligne conserve le panier original', () => {
    const next = run(
      { ...INITIAL_SESSION, cart: [plateLine, kioskLine] },
      { type: 'editLine', lineId: plateLine.id, catalog },
      { type: 'patchPlate', patch: { extraXl: true } },
      { type: 'resetPlate' },
    );
    expect(next.cart).toEqual([plateLine, kioskLine]);
    expect(next.editingLineId).toBeNull();
  });

  it('l’état de composition survit à un changement de profil (réponse à l’aide, langue)', () => {
    const start = run(
      INITIAL_SESSION,
      { type: 'patchPlate', patch: { pastaId: 'pasta-complete' } },
      { type: 'setPlateStep', step: 'sauce' },
    );
    const adapted = run(
      start,
      { type: 'setLanguage', language: 'ru' },
      { type: 'answerHelp', answer: 'accepted' },
    );
    expect(adapted.plate.pastaId).toBe('pasta-complete');
    expect(adapted.plateStep).toBe('sauce');
  });

  it('answerHelp referme la demande d’aide et reset efface tout (écran public)', () => {
    const asked = run(INITIAL_SESSION, { type: 'requestHelp', requested: true });
    expect(run(asked, { type: 'answerHelp', answer: 'declined' }).helpRequested).toBe(false);
    const full = run(
      INITIAL_SESSION,
      { type: 'addLine', line: plateLine },
      { type: 'login', customer, sessionToken: 's' },
      { type: 'setHighContrast', enabled: true },
    );
    expect(run(full, { type: 'reset' })).toEqual(INITIAL_SESSION);
  });
});
