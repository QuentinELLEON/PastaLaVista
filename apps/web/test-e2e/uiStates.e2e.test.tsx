import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { ProductDto } from '@pastalavista/shared';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/** Détail technique que l'écran ne doit jamais répéter au client. */
const TECHNICAL = 'ECONNRESET at repository.update (line 42)';

/** États d'erreur et états vides : chacun s'explique et propose une issue. */
describe('états d’erreur et états vides', () => {
  let api: FastifyInstance;
  let failure: { path: RegExp; code: string } | null = null;
  // Toutes les catégories ont des produits : le test de l'état vide en masque une
  let hiddenCategoryId: string | null = null;

  beforeEach(async () => {
    failure = null;
    hiddenCategoryId = null;
    window.sessionStorage.clear();
    const container = createContainer({
      policy: { ttlMinutes: 30, loginSessionTtlSeconds: 120, mockAuthEnabled: true },
    });
    api = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
    setFetcher(async (input, init) => {
      const url = new URL(String(input));
      if (failure?.path.test(url.pathname)) {
        return new Response(JSON.stringify({ error: { code: failure.code, message: TECHNICAL } }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        });
      }
      const response = await api.inject({
        method: (init?.method ?? 'GET') as 'GET' | 'POST' | 'PUT',
        url: `${url.pathname}${url.search}`,
        headers: (init?.headers ?? {}) as Record<string, string>,
        payload: typeof init?.body === 'string' ? init.body : undefined,
      });
      return new Response(withoutHiddenCategory(url.pathname, response.body), {
        status: response.statusCode,
        headers: { 'content-type': String(response.headers['content-type'] ?? 'application/json') },
      });
    });
  });

  function withoutHiddenCategory(pathname: string, body: string): string {
    if (hiddenCategoryId === null || !pathname.endsWith('/catalog/products')) return body;
    const { products } = JSON.parse(body) as { products: ProductDto[] };
    const visible = products.filter((product) => product.categoryId !== hiddenCategoryId);
    return JSON.stringify({ products: visible });
  }

  afterEach(async () => {
    cleanup();
    await api.close();
  });

  const press = async (name: string | RegExp) =>
    fireEvent.click(await screen.findByRole('button', { name }));

  function openApp(path: string) {
    window.history.pushState({}, '', path);
    return render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
  }

  async function menu() {
    openApp('/kiosk');
    await press('Sur place');
  }

  async function payWithOneDish() {
    await menu();
    await press(/La Classique/);
    await screen.findByText('Ma commande · 1 article');
    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });
  }

  it('catalogue indisponible : un message pour le client, sans jargon, et une relance', async () => {
    failure = { path: /catalog/, code: 'INTERNAL' };
    openApp('/kiosk');
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/demandez à un employé/);
    expect(alert.textContent).not.toMatch(/API|ECONNRESET/);

    failure = null;
    await press('Réessayer');
    await screen.findByRole('heading', { name: 'Où mangez-vous ?' });
  });

  it('paiement en échec : message traduit, aucun détail technique, panier conservé', async () => {
    // jsdom ne défile pas : on vérifie que l'écran demande à amener l'erreur dans la vue
    const shown: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) {
      shown.push(this.getAttribute('role') ?? '');
    };
    await payWithOneDish();
    failure = { path: /\/pay$/, code: 'INTERNAL' };
    await press('Payer');

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Votre commande est conservée/);
    await waitFor(() => expect(shown).toContain('alert'));
    expect(document.body.textContent).not.toContain(TECHNICAL);
    expect(screen.getByRole('heading', { name: 'La Classique' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Recommencer une commande' })).toBeNull();
  });

  it('commande expirée au paiement : on le dit et on propose de repartir', async () => {
    await payWithOneDish();
    failure = { path: /\/pay$/, code: 'DRAFT_EXPIRED' };
    await press('Payer');

    expect((await screen.findByRole('alert')).textContent).toBe('Cette commande a expiré.');
    await press('Recommencer une commande');
    await screen.findByRole('heading', { name: 'Où mangez-vous ?' });
  });

  it('panier vidé au paiement : plus de moyen de paiement, un retour au menu', async () => {
    await payWithOneDish();
    await press('Retirer une portion');

    expect(screen.getByRole('status').textContent).toBe('Votre commande est vide');
    expect(screen.queryByRole('region', { name: 'Moyen de paiement' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Une boisson avec ça ?' })).toBeNull();
    await press('Voir le menu');
    await screen.findByText('Ma commande · 0 article');
  });

  it('rubrique sans produit : masquée sur la borne comme sur le smartphone (L30)', async () => {
    hiddenCategoryId = 'cat-desserts';
    await menu();
    await screen.findByRole('button', { name: /La Classique/ });
    expect(screen.queryByRole('button', { name: 'Desserts' })).toBeNull();
    cleanup();

    openApp('/m/menu');
    await screen.findByRole('button', { name: 'Boissons' });
    expect(screen.queryByRole('button', { name: 'Desserts' })).toBeNull();
  });

  it('desserts proposés sur la borne et sur le smartphone (L31)', async () => {
    await menu();
    await press('Desserts');
    await screen.findByRole('button', { name: /Tiramisu/ });
    cleanup();

    openApp('/m/menu');
    await press('Desserts');
    await screen.findByText('Yaourt grec, miel et noix');
  });

  it('formules proposées dans Menus, sur la borne et sur le smartphone', async () => {
    await menu();
    await press('Menus');
    await press(/Menu Protéiné/);
    await screen.findByText('Ma commande · 1 article');
    cleanup();

    openApp('/m/menu');
    await press('Menus');
    await screen.findByText('Menu Classique');
    await screen.findByText('La Classique, limonade, panna cotta');
  });

  it('habitué reconnu en bas de l’accueil : la salutation revient dans la vue', async () => {
    openApp('/kiosk');
    // La simulation du scan n’est active qu’une fois la session de connexion créée
    await screen.findByRole('img', { name: 'Déjà client ?' });
    const scan = screen.getByRole('button', { name: /toucher pour simuler/ });
    // jsdom ne met rien en page : on simule un client qui a fait défiler l'accueil
    const content = screen.getByRole('main');
    Object.defineProperty(content, 'scrollTop', { value: 259, writable: true });

    fireEvent.click(scan);
    await screen.findByRole('heading', { name: /Bonjour/ }, { timeout: 6000 });
    expect(screen.getByRole('main').scrollTop).toBe(0);
  }, 15_000);

  it('accorde le nombre d’articles', async () => {
    await menu();
    await press(/La Classique/);
    await screen.findByText('Ma commande · 1 article');
    await press(/La Veggie/);
    await screen.findByText('Ma commande · 2 articles');
  });
});
