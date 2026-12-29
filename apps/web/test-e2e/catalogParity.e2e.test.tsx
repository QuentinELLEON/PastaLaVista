import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

type Offer = Record<string, string[]>;

/** Même offre sur la borne et le smartphone (L30) : mêmes rubriques, dans le même ordre, mêmes plats. */
describe('parité du catalogue entre la borne et le smartphone', () => {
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

  const texts = (selector: string) =>
    [...document.querySelectorAll(selector)].map((node) => node.textContent?.trim() ?? '');

  /** Parcourt chaque rubrique ; « Composer » ouvre la composition, sa liste est vide. */
  function browse(categories: HTMLElement, products: () => string[]): Offer {
    const names = within(categories)
      .getAllByRole('button')
      .map((button) => button.textContent?.trim() ?? '');
    return Object.fromEntries(
      names.map((name) => {
        if (name === 'Composer') return [name, []];
        fireEvent.click(within(categories).getByRole('button', { name }));
        return [name, products()];
      }),
    );
  }

  async function kioskOffer(): Promise<Offer> {
    openApp('/kiosk');
    fireEvent.click(await screen.findByRole('button', { name: 'Sur place' }));
    const rail = await screen.findByRole('navigation', { name: 'Catégories' });
    await screen.findByRole('button', { name: /La Classique/ });
    // La tuile « Composer mon assiette » des populaires est un raccourci, pas un plat
    return browse(rail, () =>
      texts('.k-grid .tile__name').filter((name) => name !== 'Composer mon assiette'),
    );
  }

  async function phoneOffer(): Promise<Offer> {
    openApp('/m/menu');
    const chips = await screen.findByRole('group', { name: 'Catégories' });
    await screen.findByRole('button', { name: 'Ajouter La Classique' });
    return browse(chips, () => texts('.p-list .p-row__name'));
  }

  it('mêmes rubriques, dans le même ordre, avec les mêmes plats', async () => {
    const kiosk = await kioskOffer();
    cleanup();
    const phone = await phoneOffer();

    expect(Object.keys(kiosk)).toEqual([
      'Pour vous',
      'Composer',
      'Populaires',
      'Boissons',
      'Desserts',
      'Menus',
    ]);
    expect(phone).toEqual(kiosk);
    expect(kiosk.Desserts?.length).toBeGreaterThan(0);
  });

  it('« Composer » ouvre la composition sur les deux appareils', async () => {
    openApp('/m/menu');
    const chips = await screen.findByRole('group', { name: 'Catégories' });
    fireEvent.click(within(chips).getByRole('button', { name: 'Composer' }));
    expect(await screen.findByRole('button', { name: /Penne/ })).toBeTruthy();
    cleanup();

    openApp('/kiosk');
    fireEvent.click(await screen.findByRole('button', { name: 'Sur place' }));
    const rail = await screen.findByRole('navigation', { name: 'Catégories' });
    fireEvent.click(within(rail).getByRole('button', { name: 'Composer' }));
    expect(await screen.findByRole('button', { name: /Penne/ })).toBeTruthy();
  });
});
