import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/** Les écrans réels déclarent bien ce qu'il faut pour que l'aide ciblée réponde juste (A15). */
describe('aide ciblée : parcours réels', () => {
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

  const openApp = (path: string) => {
    window.history.pushState({}, '', path);
    return render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
  };
  const insist = async (name: string) => {
    const button = await screen.findByRole('button', { name });
    fireEvent.pointerDown(button, { clientX: 50, clientY: 50 });
    fireEvent.pointerDown(button, { clientX: 50, clientY: 50 });
  };

  it.each([
    ['borne : « Continuer » sans langue', '/kiosk', 'Continuer', /touchez d’abord une langue/],
    ['borne : étape suivante sans pâtes', '/kiosk/compose', 'Étape suivante', /type de pâtes/],
    ['borne : payer avec un panier vide', '/kiosk/menu', 'Payer', /ajoutez d’abord un article/],
    ['smartphone : étape suivante sans pâtes', '/m/compose', 'Suivant', /type de pâtes/],
  ])('%s', async (_label, path, button, message) => {
    openApp(path);
    await insist(button);
    expect(await screen.findByText(message)).not.toBeNull();
  });

  it('un seul appui sur le bouton inactif n’affiche rien', async () => {
    openApp('/kiosk/compose');
    fireEvent.pointerDown(await screen.findByRole('button', { name: 'Étape suivante' }));
    expect(document.querySelector('[data-targeted-help]')).toBeNull();
  });

  it('deux codes refusés à la borne : le format est montré', async () => {
    openApp('/kiosk/retrieve');
    const field = await screen.findByLabelText('Code de commande');
    for (const value of ['x', 'PL-0000']) {
      fireEvent.change(field, { target: { value } });
      fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    }
    expect(
      await screen.findByText(/Exemple de code : PL-1234, soit PL- suivi de 4 chiffres/),
    ).not.toBeNull();
  });

  it('un même code refusé deux fois par le serveur compte deux fois', async () => {
    openApp('/kiosk/retrieve');
    const field = await screen.findByLabelText('Code de commande');
    fireEvent.change(field, { target: { value: 'PL-0000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await screen.findByText('Code introuvable. Vérifiez et réessayez.');
    expect(document.querySelector('[data-targeted-help]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText(/Exemple de code : PL-1234/)).not.toBeNull();
  });
});
