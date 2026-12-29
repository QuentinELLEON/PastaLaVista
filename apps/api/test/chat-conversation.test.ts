import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatReplyDto, ChatRequest, Locale } from '@pastalavista/shared';
import { createContainer } from '../src/composition-root';
import { MemoryConversationStore } from '../src/infrastructure/memory/conversation-store';
import {
  buildTestContext,
  FakeClock,
  LOGIN_TTL_SECONDS,
  SequentialIds,
  TTL_MINUTES,
  type TestContext,
} from './support';

const EXPIRY_MINUTES = 11;

describe('Assistant : conversation et commandes', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = buildTestContext();
  });
  const ask = (message: string, options: Partial<ChatRequest> = {}) =>
    ctx.container.chat.reply({ message, locale: 'fr', ...options });
  /** Poursuit la conversation ouverte par une réponse précédente. */
  const follow = (previous: ChatReplyDto, message: string, options: Partial<ChatRequest> = {}) =>
    ask(message, { conversationId: previous.conversationId, ...options });

  it.each<[Locale, string, string]>([
    ['fr', 'Beaucoup de protéines', 'Ajoute la première'],
    ['en', 'Lots of protein', 'Add the first one'],
    ['ru', 'Много белка', 'Добавь первое'],
  ])('comprend « la première » (%s)', async (locale, need, command) => {
    const proposed = await ask(need, { locale });
    const reply = await follow(proposed, command, { locale });
    expect(reply.intent).toBe('add-to-order');
    expect(reply.suggestions).toEqual([proposed.suggestions[0]]);
    expect(reply.draft).toBeUndefined();
  });

  it('deux conversations ne voient jamais les données l’une de l’autre', async () => {
    const first = await ask('Beaucoup de protéines');
    const second = await ask('Je veux un plat sans gluten');
    expect(first.conversationId).not.toBe(second.conversationId);
    expect((await follow(first, 'Ajoute la première')).suggestions).toEqual([first.suggestions[0]]);
    expect((await follow(second, 'Ajoute la première')).suggestions).toEqual([
      second.suggestions[0],
    ]);

    await follow(first, 'Ajoute la première', { keepDraft: true });
    const other = await follow(second, 'Enlève la boisson', { keepDraft: true });
    expect(other.text).toContain('pas encore de commande');
  });

  it('sans conversation valide, demande une précision au lieu de deviner', async () => {
    for (const conversationId of [undefined, 'inconnu']) {
      const reply = await ask('Ajoute la première', { conversationId });
      expect(reply.intent).toBe('add-to-order');
      expect(reply.suggestions).toHaveLength(0);
      expect(reply.text).toContain('Je ne sais pas de quel plat');
      expect(reply.conversationId).toBeUndefined();
    }
    const opened = await ask('Beaucoup de protéines', { conversationId: 'inconnu' });
    expect(opened.conversationId).not.toBe('inconnu');
  });

  it('oublie une conversation après le délai, qui glisse à chaque message', async () => {
    const proposed = await ask('Beaucoup de protéines');
    ctx.clock.advanceMinutes(8);
    await follow(proposed, 'Bonjour');
    ctx.clock.advanceMinutes(8);
    expect((await follow(proposed, 'Ajoute la première')).suggestions).toHaveLength(1);
    ctx.clock.advanceMinutes(EXPIRY_MINUTES);
    expect((await follow(proposed, 'Ajoute la première')).suggestions).toHaveLength(0);
  });

  it('borne le nombre de conversations en oubliant la plus ancienne', async () => {
    const store = new MemoryConversationStore(new FakeClock(), new SequentialIds(), {
      ttlMinutes: 10,
      maxCount: 2,
    });
    const ids = [];
    for (let i = 0; i < 3; i += 1) ids.push(await store.save(undefined, { suggestions: [] }));
    expect(await store.get(ids[0] as string)).toBeNull();
    expect(await store.get(ids[1] as string)).not.toBeNull();
    expect(await store.get(ids[2] as string)).not.toBeNull();
  });

  it.each<[string, string]>([
    ['Ajoute une boisson', 'Eau, Limonade, Jus d’orange'],
    ['Ajoute des penne', 'Avec quelle sauce'],
    ['Ajoute du parmesan', 'Avec quelles pâtes'],
    ['Retire le parmesan', 'des plats, des boissons ou des desserts entiers'],
  ])('« %s » demande ce qui manque', async (message, expected) => {
    const reply = await ask(message);
    expect(reply.text).toContain(expected);
    expect(reply.suggestions).toHaveLength(0);
    expect(reply.remove).toBeUndefined();
  });

  it('ajoute un plat ou un dessert désigné par son nom', async () => {
    const plate = await ask('Ajoute des penne bolognaise');
    expect(plate.suggestions[0]?.lines[0]).toMatchObject({
      productId: 'pasta-penne',
      options: [{ productId: 'sauce-bolognaise', quantity: 1 }],
    });
    const dessert = await ask('Ajoute un tiramisu');
    expect(dessert.suggestions[0]?.lines[0]?.productId).toBe('dessert-tiramisu');
  });

  it('propose le retrait au navigateur, qui garde son panier', async () => {
    const reply = await ask('Enlève la boisson');
    expect(reply.intent).toBe('remove-from-order');
    expect(reply.remove?.productIds).toEqual(['drink-eau', 'drink-limonade', 'drink-jus']);
  });

  it('une envie dite avec « je prends » reste une demande', async () => {
    expect((await ask('Je prends un plat sans gluten')).intent).toBe('diet');
  });

  it('tient un brouillon pour un client externe, à retrouver à la borne', async () => {
    const keepDraft = true;
    const proposed = await ask('Beaucoup de protéines', { keepDraft });
    const added = await follow(proposed, 'Ajoute la première', { keepDraft });
    expect(added.draft?.code).toMatch(/^PL-\d{4}$/);
    expect(added.text).toContain(added.draft?.code);
    expect(added.draft?.lines).toEqual(proposed.suggestions[0]?.lines);

    const withWater = await follow(added, 'Ajoute une eau', { keepDraft });
    expect(withWater.draft?.lines).toHaveLength(2);
    expect(withWater.draft?.code).toBe(added.draft?.code);

    const without = await follow(withWater, 'Enlève la boisson', { keepDraft });
    expect(without.draft?.lines).toHaveLength(1);
    expect(without.text).toContain('Eau');
    expect(without.draft?.totals).toEqual(added.draft?.totals);
    expect((await follow(without, 'Enlève la boisson', { keepDraft })).text).toContain(
      'rien de tel',
    );
    expect((await follow(without, 'Enlève la première', { keepDraft })).text).toContain(
      'seul article',
    );

    const retrieved = await ctx.container.drafts.retrieve({
      kioskId: 'kiosk-01',
      code: added.draft?.code,
    });
    expect(retrieved.lines).toHaveLength(1);
    const late = await follow(without, 'Ajoute une eau', { keepDraft });
    expect(late.text).toContain('à la borne');
    expect(late.draft).toBeUndefined();
  });

  it('ne crée aucun brouillon pour l’application web', async () => {
    const draftTools = { createDraft: vi.fn(), getDraft: vi.fn(), updateDraft: vi.fn() };
    const { chat } = createContainer({
      draftTools,
      policy: {
        ttlMinutes: TTL_MINUTES,
        loginSessionTtlSeconds: LOGIN_TTL_SECONDS,
        mockAuthEnabled: true,
      },
    });
    const proposed = await chat.reply({ message: 'Beaucoup de protéines', locale: 'fr' });
    const { conversationId } = proposed;
    for (const message of ['Ajoute la première', 'Enlève la boisson']) {
      await chat.reply({ message, locale: 'fr', conversationId });
    }
    for (const tool of Object.values(draftTools)) expect(tool).not.toHaveBeenCalled();
  });
});
