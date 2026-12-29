import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';
import { NUTRITION_SWITCH, turnNutritionOnFromHelp } from './nutritionHelp';

/** Commandes nutrition et filtres montrées selon le profil, avec la vraie API (L32). */
describe('commandes nutrition et filtres selon le profil', () => {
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

  function expectStandardHead() {
    expect(screen.queryByRole('switch', { name: NUTRITION_SWITCH })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mode protéines' })).toBeNull();
    expect(
      screen
        .getByRole('button', { name: 'Allergènes et régimes' })
        .closest('[data-promoted]')
        ?.getAttribute('data-promoted'),
    ).toBe('false');
  }

  it.each(['/kiosk/menu', '/m/menu'])(
    '%s, client anonyme sans signal : seulement l’accès « Allergènes »',
    async (path) => {
      openApp(path);
      await screen.findAllByText(/La Classique/);
      expectStandardHead();
    },
  );

  it('l’accès reste mis en avant après utilisation, même après réinitialisation', async () => {
    openApp('/kiosk/menu');
    const trigger = await screen.findByRole('button', { name: 'Allergènes et régimes' });
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Gluten' }));
    expect(trigger.textContent).toContain('Gluten');
    fireEvent.click(screen.getByRole('button', { name: 'Effacer les filtres' }));
    expect(trigger.textContent).not.toContain('Gluten');
    expect(trigger.closest('[data-promoted]')?.getAttribute('data-promoted')).toBe('true');
  });

  it('les fusilli mettent l’accès en avant sans cocher de filtre', async () => {
    openApp('/kiosk/compose');
    fireEvent.click(await screen.findByRole('button', { name: /Fusilli maïs-riz/ }));
    const trigger = screen.getByRole('button', { name: 'Allergènes et régimes' });
    expect(trigger.closest('[data-promoted]')?.getAttribute('data-promoted')).toBe('true');
    fireEvent.click(trigger);
    expect(await screen.findAllByRole('checkbox')).toHaveLength(18);
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
  });

  it('les kcal choisies dans l’aide gardent l’interrupteur en tête ; « Masquer » le retire', async () => {
    openApp('/kiosk/menu');
    await screen.findAllByText(/La Classique/);
    await turnNutritionOnFromHelp();
    const toggle = screen.getByRole('switch', { name: NUTRITION_SWITCH });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(screen.getAllByText(/kcal · /).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Masquer' }));
    expectStandardHead();
    expect(screen.queryAllByText(/kcal · /)).toHaveLength(0);
  });
});
