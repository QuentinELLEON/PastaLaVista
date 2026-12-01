import { beforeEach, describe, expect, it } from 'vitest';
import type { CreateDraftRequest } from '@pastalavista/shared';
import { buildApp } from '../src/http/app';
import { buildTestContext, phoneDraft, type TestContext } from './support';

const line = (productId: string, quantity = 1) => ({
  productId,
  quantity,
  extraXl: false,
  options: [],
});

// 9,50 + 10,00 + 1,50 + 2,00 = 23,00 €
const DUO_LINES: CreateDraftRequest['lines'] = [
  line('comp-classique'),
  line('comp-veggie'),
  line('drink-eau'),
  line('drink-jus'),
];

const payment = { kioskId: 'kiosk-01', method: 'card', useSavedCard: false } as const;

describe('offre duo : prix calculé et vérifié par l’API', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = buildTestContext();
  });

  const kioskDraft = (overrides: Partial<CreateDraftRequest> = {}) =>
    ctx.container.drafts.create(
      phoneDraft({
        origin: 'kiosk',
        kioskId: 'kiosk-01',
        customerId: null,
        lines: DUO_LINES,
        ...overrides,
      }),
    );

  it('le total affiché, le total payé et le total enregistré sont identiques', async () => {
    const draft = await kioskDraft({ offerId: 'duo' });
    const shown = await ctx.container.drafts.toDto(draft);
    expect(shown).toMatchObject({
      offerId: 'duo',
      totals: { totalCents: 2070, discountCents: 230 },
    });

    const result = await ctx.container.payments.pay(draft.id, draft.token, payment);
    expect(result.payment.amountCents).toBe(2070);
    expect(result.order).toMatchObject({ totalCents: 2070, discountCents: 230, offerId: 'duo' });
    expect(await ctx.repositories.orders.findById(result.order.id)).toMatchObject({
      totalCents: 2070,
    });
  });

  it('sans offre acceptée, un panier éligible est payé au prix plein', async () => {
    const draft = await kioskDraft();
    const result = await ctx.container.payments.pay(draft.id, draft.token, payment);
    expect(result.payment.amountCents).toBe(2300);
    expect(result.order).not.toHaveProperty('offerId');
    expect(result.order).not.toHaveProperty('discountCents');
  });

  it('recalcule après le retrait d’un article, en gardant l’offre acceptée', async () => {
    const draft = await kioskDraft({ offerId: 'duo' });
    const update = { mode: 'dine-in', locale: 'fr' } as const;

    const smaller = await ctx.container.drafts.update(draft.id, draft.token, {
      ...update,
      lines: DUO_LINES.slice(0, 3),
    });
    expect(smaller.offerId).toBe('duo');
    expect((await ctx.container.drafts.toDto(smaller)).totals).toMatchObject({ totalCents: 2100 });

    const restored = await ctx.container.drafts.update(draft.id, draft.token, {
      ...update,
      lines: DUO_LINES,
    });
    expect((await ctx.container.drafts.toDto(restored)).totals.totalCents).toBe(2070);

    const withdrawn = await ctx.container.drafts.update(draft.id, draft.token, {
      ...update,
      lines: DUO_LINES,
      offerId: null,
    });
    const result = await ctx.container.payments.pay(withdrawn.id, withdrawn.token, payment);
    expect(result.order.totalCents).toBe(2300);
  });

  it('ignore tout montant envoyé par le client et refuse une offre inconnue', async () => {
    const app = await buildApp(ctx.container, { corsOrigins: [], logLevel: 'silent' });
    const post = (body: Record<string, unknown>) =>
      app.inject({
        method: 'POST',
        url: '/api/v1/order-drafts',
        payload: {
          origin: 'kiosk',
          kioskId: 'kiosk-01',
          mode: 'dine-in',
          locale: 'fr',
          lines: DUO_LINES,
          ...body,
        },
      });

    const cheated = await post({
      offerId: 'duo',
      totalCents: 1,
      discountCents: 2299,
      totals: { totalCents: 1 },
    });
    expect(cheated.json().draft.totals).toMatchObject({ totalCents: 2070, discountCents: 230 });

    expect((await post({ offerId: 'gratuit' })).statusCode).toBe(400);
    await app.close();
  });
});
