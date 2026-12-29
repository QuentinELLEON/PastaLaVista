import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/** Onglet « Pour vous » et emplacements de suggestion (L34), avec la vraie API. */
describe('suggestions « Pour vous », après l’ajout et avant de payer', () => {
  let api: FastifyInstance;

  beforeEach(async () => {
    window.sessionStorage.clear();
    const container = createContainer({
      policy: { ttlMinutes: 30, loginSessionTtlSeconds: 120, mockAuthEnabled: true },
    });
    api = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
    setFetcher(async (input, init) => {
      const url = new URL(String(input));
      const response = await api.inject({
        method: (init?.method ?? 'GET') as 'GET' | 'POST' | 'PUT',
        url: `${url.pathname}${url.search}`,
        headers: (init?.headers ?? {}) as Record<string, string>,
        payload: typeof init?.body === 'string' ? init.body : undefined,
      });
      return new Response(response.body, {
        status: response.statusCode,
        headers: { 'content-type': String(response.headers['content-type'] ?? 'application/json') },
      });
    });
  });

  afterEach(async () => {
    cleanup();
    await api.close();
  });

  function openApp(path: string) {
    window.history.pushState({}, '', path);
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
  }
  const press = async (name: string | RegExp) =>
    fireEvent.click(await screen.findByRole('button', { name }));
  const drinkOffer = () => screen.queryByRole('region', { name: 'Une boisson avec ça ?' });
  const dessertOffer = () => screen.queryByRole('region', { name: 'Un dessert pour finir ?' });

  it('borne, session anonyme : onglet ouvert et rempli, complément après l’ajout, dessert au paiement', async () => {
    openApp('/kiosk');
    await press('Sur place');
    const rail = await screen.findByRole('navigation', { name: 'Catégories' });
    const forYou = within(rail).getByRole('button', { name: 'Pour vous' });
    expect(within(rail).getAllByRole('button')[0]).toBe(forYou);
    expect(forYou.getAttribute('aria-current')).toBe('step');
    expect(await screen.findByRole('heading', { name: 'Pour vous' })).toBeTruthy();
    expect(document.querySelectorAll('.k-grid .tile').length).toBeGreaterThan(1);
    expect(drinkOffer()).toBeNull();

    await press(/La Classique/);
    const offer = await screen.findByRole('region', { name: 'Une boisson avec ça ?' });
    expect(within(offer).getByText('Pour accompagner : La Classique')).toBeTruthy();
    fireEvent.click(within(offer).getByRole('button', { name: /^Eau/ }));
    expect(drinkOffer()).toBeNull();
    expect(await screen.findByText('Ma commande · 2 articles')).toBeTruthy();

    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });
    expect(dessertOffer()).not.toBeNull();
  });

  it('« Non merci » : la suggestion refusée ne revient pas dans la session', async () => {
    openApp('/kiosk');
    await press('Sur place');
    await press(/La Classique/);
    const offer = await screen.findByRole('region', { name: 'Une boisson avec ça ?' });
    fireEvent.click(within(offer).getByRole('button', { name: 'Non merci' }));
    expect(drinkOffer()).toBeNull();

    await press(/La Veggie/);
    // La boisson refusée ne revient pas : le complément suivant est un dessert
    expect(await screen.findByRole('region', { name: 'Un dessert pour finir ?' })).toBeTruthy();
    expect(drinkOffer()).toBeNull();
    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });
    expect(drinkOffer()).toBeNull();
  });

  it('smartphone : même onglet par défaut, mêmes emplacements', async () => {
    openApp('/m/menu');
    const chips = await screen.findByRole('group', { name: 'Catégories' });
    expect(
      within(chips).getByRole('button', { name: 'Pour vous' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await press('Ajouter La Classique');
    expect(await screen.findByRole('region', { name: 'Une boisson avec ça ?' })).toBeTruthy();

    await press(/Voir ma commande · 1/);
    await screen.findByRole('button', { name: 'Obtenir mon QR code' });
    expect(drinkOffer()).not.toBeNull();
  });

  it('le panneau de développement dit quelle règle a produit chaque suggestion affichée', async () => {
    openApp('/kiosk');
    await press('Dev');
    await press('Sur place');
    await press(/La Classique/);
    await screen.findByRole('region', { name: 'Une boisson avec ça ?' });
    const panel = screen.getByRole('complementary');
    fireEvent.click(within(panel).getByText(/Suggestions affichées/));
    expect(within(panel).getAllByText(/SG-for-you-popular/).length).toBeGreaterThan(0);
    expect(within(panel).getByText(/SG-after-add-drink/)).toBeTruthy();
  });
});
