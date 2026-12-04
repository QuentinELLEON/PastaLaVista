import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { PayDraftResponse } from '@pastalavista/shared';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/** Offre duo à la borne, avec la vraie API : accord obligatoire et un seul montant partout. */
describe('offre duo à la borne', () => {
  let api: FastifyInstance;
  let paid: PayDraftResponse | null;

  beforeEach(async () => {
    paid = null;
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
      if (url.pathname.endsWith('/pay')) paid = response.json() as PayDraftResponse;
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

  const press = async (name: string | RegExp) =>
    fireEvent.click(await screen.findByRole('button', { name }));
  const payDock = () => screen.getByRole('region', { name: 'Total à payer' });
  const offerCard = () => screen.queryByRole('region', { name: 'Offre duo −10 %' });

  /** Deux plats suffisent à proposer l'offre : on ne demande jamais « Vous êtes plusieurs ? » (L33). */
  async function orderForTwo(drinks: boolean) {
    window.history.pushState({}, '', '/kiosk');
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
    await press('Sur place');
    await press(/La Classique/);
    await press(/La Veggie/);
    if (drinks) {
      // La première boisson vient de la suggestion « après l'ajout » : à deux plats, une pour chacun (L35)
      const afterAdd = await screen.findByRole('region', { name: 'Une boisson pour chacun ?' });
      fireEvent.click(within(afterAdd).getByRole('button', { name: /^Eau/ }));
      await press('Boissons');
      await press(/Jus d’orange/);
    }
    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });
  }

  it('sans accord le prix ne change pas ; après accord, un seul total partout', async () => {
    await orderForTwo(true);
    expect(offerCard()).not.toBeNull();
    // L'offre remplace la suggestion de boisson, elle ne s'ajoute pas
    expect(screen.queryByRole('region', { name: /Une boisson/ })).toBeNull();
    expect(within(payDock()).getByText(/23,00/)).not.toBeNull();

    await press('Profiter de l’offre');
    expect(within(payDock()).getByText(/20,70/)).not.toBeNull();
    expect(within(offerCard()!).getByRole('status').textContent).toMatch(/2,30/);

    await press('Payer');
    await screen.findByText(/^A0[0-9]{2}$/);
    expect(paid?.payment.amountCents).toBe(2070);
    expect(paid?.order.totals).toMatchObject({ totalCents: 2070, discountCents: 230 });
  });

  it('retirer un article suspend la remise et dit ce qui manque', async () => {
    await orderForTwo(true);
    await press('Profiter de l’offre');
    const water = screen.getByRole('heading', { name: 'Eau' }).closest('section')!;
    fireEvent.click(within(water).getByRole('button', { name: 'Retirer une portion' }));

    expect(within(payDock()).getByText(/21,50/)).not.toBeNull();
    expect(within(offerCard()!).getByRole('status').textContent).toMatch(/boissons : 1/);
  });

  it('aucune question sur le groupe ; un seul plat ne propose pas l’offre', async () => {
    window.history.pushState({}, '', '/kiosk');
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
    await press('Sur place');
    expect(screen.queryByRole('button', { name: /plusieurs/ })).toBeNull();
    await press(/La Classique/);
    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });
    expect(offerCard()).toBeNull();
  });

  it('retirer le deuxième plat retire l’offre', async () => {
    await orderForTwo(false);
    expect(offerCard()).not.toBeNull();
    const veggie = screen.getByRole('heading', { name: 'La Veggie' }).closest('section')!;
    fireEvent.click(within(veggie).getByRole('button', { name: 'Retirer une portion' }));
    expect(offerCard()).toBeNull();
  });

  it('ignorée, elle ne revient pas et le prix reste plein', async () => {
    await orderForTwo(true);
    expect(offerCard()).not.toBeNull();
    await press('Retour');
    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });

    expect(offerCard()).toBeNull();
    await press('Payer');
    await screen.findByText(/^A0[0-9]{2}$/);
    expect(paid?.payment.amountCents).toBe(2300);
    expect(paid?.order.totals).not.toHaveProperty('discountCents');
  });
});
