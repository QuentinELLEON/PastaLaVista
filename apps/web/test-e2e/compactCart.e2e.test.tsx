import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/** Barre compacte à la borne (L29) : le détail de la commande n'apparaît qu'au récapitulatif. */
describe('barre de commande compacte à la borne', () => {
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

  const press = async (name: string | RegExp) =>
    fireEvent.click(await screen.findByRole('button', { name }));

  async function menu() {
    window.history.pushState({}, '', '/kiosk');
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
    await press('Sur place');
  }

  it('le menu ne montre que le nombre d’articles et le total, sans les lignes', async () => {
    await menu();
    await press(/La Classique/);
    const bar = await screen.findByRole('region', { name: 'Ma commande · 1 article' });
    expect(within(bar).queryByText(/La Classique/)).toBeNull();
    expect(within(bar).getByText(/9,50/)).not.toBeNull();
    expect(within(bar).getByRole('button', { name: 'Annuler' })).not.toBeNull();
    expect(within(bar).getByRole('button', { name: 'Payer' })).not.toBeNull();
  });

  it('un ajout est annoncé et le compteur s’anime', async () => {
    await menu();
    const status = within(screen.getByRole('region', { name: /Ma commande/ })).getByRole('status');
    expect(status.textContent).toBe('Ma commande · 0 article');
    // Rien ne s'anime à l'arrivée sur l'écran
    expect(status.querySelector('.k-dock__bump')).toBeNull();

    await press(/La Classique/);
    expect(status.textContent).toBe('Ma commande · 1 article');
    expect(status.querySelector('.k-dock__bump')).not.toBeNull();
  });

  it('la composition ne liste pas les ingrédients dans la barre', async () => {
    await menu();
    await press(/Composer mon assiette/);
    const bar = await screen.findByRole('region', { name: 'Mon assiette' });
    const plateTotal = within(bar).getByText(/€/).textContent;
    const [pasta] = within(screen.getByRole('main')).getAllByRole('button', { name: /Penne/ });
    fireEvent.click(pasta!);
    expect(within(bar).queryByText(/Penne/)).toBeNull();
    expect(within(bar).getByText(/€/).textContent).not.toBe(plateTotal);
  });

  it('le récapitulatif liste la commande et en modifie les quantités', async () => {
    await menu();
    await press(/La Classique/);
    await press('Payer');
    await screen.findByRole('heading', { name: 'Votre commande' });
    const line = screen.getByRole('heading', { name: 'La Classique' }).closest('section')!;
    fireEvent.click(within(line).getByRole('button', { name: 'Ajouter une portion' }));

    const due = screen.getByRole('region', { name: 'Total à payer' });
    expect(within(due).getByText(/19,00/)).not.toBeNull();
  });
});
