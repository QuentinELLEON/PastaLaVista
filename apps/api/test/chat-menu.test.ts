import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALES, type Locale } from '@pastalavista/shared';
import { ALLERGEN_WORDS } from '../src/chat/menu-words';
import { createContainer } from '../src/composition-root';
import { McpAssistantClient } from '../src/infrastructure/mcp/mcp-assistant-client';
import { createMcpServer } from '../src/mcp/server';
import { buildTestContext, LOGIN_TTL_SECONDS, TTL_MINUTES, type TestContext } from './support';

describe('Assistant : allergènes, régimes, calories, paiement', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = buildTestContext();
  });
  const ask = (message: string, locale: Locale = 'fr') =>
    ctx.container.chat.reply({ message, locale });

  it.each<[Locale, string, string]>([
    [
      'fr',
      'Est-ce que le pesto contient des fruits à coque ?',
      'traces possibles : fruits à coque',
    ],
    ['en', 'Does the pesto contain tree nuts?', 'may contain: tree nuts'],
    ['ru', 'Есть ли орехи в песто?', 'возможны следы: орехи'],
    ['en', 'Is there egg in the pesto sauce?', 'not mentioned in its declaration: eggs'],
    ['fr', 'Les penne sont-elles sans gluten ?', 'contient : gluten'],
  ])('allergènes en %s : « %s »', async (locale, message, expected) => {
    const reply = await ask(message, locale);
    expect(reply.intent).toBe('allergens');
    expect(reply.text).toContain(expected);
    expect(reply.suggestions).toHaveLength(0);
  });

  it('donnée inconnue : le dit et propose un employé', async () => {
    const reply = await ask('La limonade contient-elle du lait ?');
    expect(reply.text).toContain('informations sur les allergènes incomplètes');
    expect(reply.text).toContain('employé');
  });

  it('sans plat cité : liste les produits qui le déclarent et ceux sans information', async () => {
    const reply = await ask('Je suis allergique au poisson');
    expect(reply.text).toContain('Thon');
    expect(reply.text).toContain('Informations incomplètes pour : Limonade');
    expect(reply.text).toContain('employé');
  });

  it.each(LOCALES)('ne dit jamais qu’un produit est sans risque (%s)', async (locale) => {
    const products = await ctx.container.catalog.listProducts(locale);
    const allergens = Object.values(ALLERGEN_WORDS).map((words) => words[0]);
    for (const product of products) {
      for (const allergen of allergens) {
        const reply = await ask(`${product.name} : allergie ${allergen} ?`, locale);
        expect(reply.text).not.toMatch(/sans (aucun )?(risque|danger)|safe|risk.free|безопасн/i);
      }
    }
  });

  it.each<[Locale, string]>([
    ['fr', 'Je veux un plat sans gluten'],
    ['en', 'I want a gluten-free dish'],
    ['ru', 'Хочу блюдо без глютена'],
  ])('sans gluten en %s : seulement les pâtes prévues, traces signalées', async (locale, text) => {
    const reply = await ask(text, locale);
    expect(reply.intent).toBe('diet');
    expect(reply.suggestions.length).toBeGreaterThan(0);
    for (const { lines } of reply.suggestions) {
      expect(lines[0]?.productId).toBe('pasta-gluten-free');
    }
    expect(reply.text).toMatch(/traces|следы/);
  });

  it('végétarien : uniquement des produits étiquetés ainsi au catalogue', async () => {
    const products = await ctx.container.catalog.listProducts('fr');
    const vegetarian = new Set(
      products.filter((p) => p.dietTags.some((t) => t.code === 'vegetarian')).map((p) => p.id),
    );
    const reply = await ask('Je voudrais un plat végétarien');
    expect(reply.intent).toBe('diet');
    expect(reply.suggestions.length).toBeGreaterThan(0);
    for (const line of reply.suggestions.flatMap((s) => s.lines)) {
      for (const { productId } of [line, ...line.options]) {
        expect(vegetarian.has(productId) || productId === 'comp-classique').toBe(true);
      }
    }
    expect((await ask('Le pesto est-il végétarien ?')).text).toContain('pas indiqué');
  });

  it.each<[Locale, string]>([
    ['fr', 'Combien de calories dans les penne bolognaise ?'],
    ['en', 'How many calories in the penne bolognese?'],
    ['ru', 'Сколько калорий в пенне болоньезе?'],
  ])('calories en %s : celles de l’assiette citée', async (locale, message) => {
    const reply = await ask(message, locale);
    expect(reply.intent).toBe('calories');
    expect(reply.text).toContain('670');
    expect(reply.suggestions[0]?.totals.kcal).toBe(670);
    // La question propose aussi d'afficher les calories à l'écran
    expect(reply.settings).toEqual({ settings: { showNutrition: true }, origin: 'inferred' });
  });

  it('les calories ne masquent ni un réglage explicite ni un besoin', async () => {
    expect((await ask('Affichez les calories')).intent).toBe('adjust-display');
    expect((await ask('Beaucoup de calories et de protéines')).intent).toBe('recommend');
  });

  it.each<[Locale, string]>([
    ['fr', 'Je peux payer ici ?'],
    ['en', 'Can I pay here?'],
    ['ru', 'Можно оплатить здесь?'],
  ])('paiement en %s : renvoie à la borne', async (locale, message) => {
    const reply = await ask(message, locale);
    expect(reply.intent).toBe('payment');
    expect(reply.text).toMatch(/borne|kiosk|киоске/);
  });
});

describe('Assistant : lecture du menu par MCP', () => {
  it('n’appelle aucun outil pour une salutation, le paiement ou un employé', async () => {
    const menuSource = { listProducts: vi.fn(() => Promise.resolve([])) };
    const { chat } = createContainer({
      menuSource,
      policy: {
        ttlMinutes: TTL_MINUTES,
        loginSessionTtlSeconds: LOGIN_TTL_SECONDS,
        mockAuthEnabled: true,
      },
    });
    for (const message of ['Bonjour', 'Je peux payer ici ?', 'Je veux parler à un employé']) {
      await chat.reply({ message, locale: 'fr' });
    }
    expect(menuSource.listProducts).not.toHaveBeenCalled();
    await chat.reply({ message: 'montre-moi le menu', locale: 'fr' });
    expect(menuSource.listProducts).toHaveBeenCalledTimes(1);
  });

  it('passe par l’outil « list_products », sur une seule connexion', async () => {
    const { container } = buildTestContext();
    const createServer = vi.fn(() => createMcpServer(container, () => undefined));
    const source = new McpAssistantClient(createServer);
    const products = await source.listProducts('fr');
    await source.listProducts('en');
    expect(createServer).toHaveBeenCalledTimes(1);
    expect(products.map((p) => p.id)).toEqual(
      (await container.catalog.listProducts('fr')).map((p) => p.id),
    );
  });

  it('signale un échec de l’outil', async () => {
    const { container } = buildTestContext();
    container.catalog.listProducts = () => Promise.reject(new Error('panne'));
    const source = new McpAssistantClient(() => createMcpServer(container, () => undefined));
    await expect(source.listProducts('fr')).rejects.toThrow('list_products');
  });
});
