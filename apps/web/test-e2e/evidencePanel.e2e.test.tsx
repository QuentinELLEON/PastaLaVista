import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { COMPARISONS } from '../src/dev/comparisons';
import { setFetcher } from '../src/services/apiClient';

/** Ce que chaque « après » doit montrer, et que « avant » ne montre pas. */
const MARKERS: Record<(typeof COMPARISONS)[number]['id'], () => boolean> = {
  connected: () => firedRules().includes('RU1'),
  hurried: () => screen.queryByRole('button', { name: 'Désactiver le mode pressé' }) !== null,
  // « Avant », sans les règles utilisateur, le mode protéines n'est pas en tête (L32)
  protein: () =>
    screen.queryByRole('button', { name: 'Mode protéines' })?.getAttribute('aria-pressed') ===
    'true',
  guided: () => firedRules().includes('RU5'),
  filters: () => screen.queryAllByText('Contient un allergène évité').length > 0,
  party: () => firedRules().includes('RU-group-offer'),
};

function firedRules(): string {
  const term = within(screen.getByRole('complementary')).getByText('Règles', { selector: 'dt' });
  return term.nextElementSibling?.textContent ?? '';
}

describe('panneau de preuves et comparaisons', () => {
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

  async function openPanel(path: string) {
    window.history.pushState({}, '', path);
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
    await press('Dev');
  }

  async function play(title: string, side: 'Avant' | 'Après') {
    const row = screen.getByRole('listitem', { name: title });
    const button = within(row).getByRole('button', { name: side });
    fireEvent.click(button);
    if (!title.startsWith('3.7')) {
      await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    }
  }

  async function menuWithOneDish() {
    await openPanel('/kiosk');
    await press('Sur place');
    await press(/La Classique/);
    await screen.findByText('Ma commande · 1 article');
    // Les plats exclus restent signalés dans leur rubrique ; « Pour vous » ne les suggère pas (D9)
    await press('Populaires');
  }

  it('joue les comparaisons 3.1 à 3.6 sans perdre la commande', async () => {
    await menuWithOneDish();
    for (const comparison of COMPARISONS) {
      const shows = MARKERS[comparison.id];
      await play(comparison.title, 'Avant');
      expect(shows(), `${comparison.id} avant`).toBe(false);
      await play(comparison.title, 'Après');
      await waitFor(() => expect(shows(), `${comparison.id} après`).toBe(true));
      await play(comparison.title, 'Avant');
      await waitFor(() => expect(shows(), `${comparison.id} retour`).toBe(false));
      expect(screen.getByText('Ma commande · 1 article')).not.toBeNull();
    }
  });

  it('explique chaque dimension : valeur, source, confiance et signaux', async () => {
    await menuWithOneDish();
    await play('3.1 Standard / connecté', 'Après');
    const panel = screen.getByRole('complementary');
    const identity = within(panel).getByText('Identité', { selector: 'b' }).closest('li')!;
    expect(identity.textContent).toMatch(/regular/);
    expect(identity.textContent).toMatch(/compte · confiance 100 %/);
    expect(identity.textContent).toMatch(/signaux : account, orders:/);
    expect(panel.textContent).toMatch(/RU1 : Compte connu/);
    for (const label of ['Dispositif', 'Commande', 'Accessibilité', 'Groupe']) {
      const row = within(panel).getByText(label, { selector: 'b' }).closest('li')!;
      expect(row.textContent, label).toMatch(/confiance \d+ %.*signaux :/);
    }
  });

  it('les clics du panneau ne comptent pas comme signaux', async () => {
    await menuWithOneDish();
    await play('3.1 Standard / connecté', 'Avant');
    const panel = screen.getByRole('complementary');
    for (let i = 0; i < 6; i += 1) {
      fireEvent.pointerDown(within(panel).getByRole('button', { name: 'Réoffrir l’aide' }));
      fireEvent.click(within(panel).getByRole('button', { name: 'Réoffrir l’aide' }), {
        detail: 1,
      });
    }
    expect(panel.textContent).toMatch(/Lenteur : médiane en attente \(0\/4\)/);
    expect(panel.textContent).toMatch(
      /Rythme \(appuis sans erreur\) : médiane en attente \(0\/4\)/,
    );
    expect(panel.textContent).toMatch(/taps ratés 0/);
  });

  it('3.7 : la commande préparée « sur smartphone » arrive à la borne', async () => {
    await openPanel('/kiosk');
    await play('3.7 Borne seule / smartphone vers borne', 'Après');
    await screen.findByRole('heading', { name: 'Votre commande en cours' });
    expect(screen.getAllByText(/La Classique/).length).toBeGreaterThan(0);

    await play('3.7 Borne seule / smartphone vers borne', 'Avant');
    await screen.findByRole('heading', { name: 'Où mangez-vous ?' });
  });
});
