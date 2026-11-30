import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/**
 * Parcours réel à la borne : les interactions sont captées et visibles dans le panneau de
 * développement, mais rien n'en sort vers l'API ni vers le stockage du navigateur.
 */
describe('événements d’interaction : captés, jamais envoyés ni stockés', () => {
  let api: FastifyInstance;
  let sent: string[] = [];

  beforeEach(async () => {
    sent = [];
    const container = createContainer({
      policy: { ttlMinutes: 30, loginSessionTtlSeconds: 120, mockAuthEnabled: true },
    });
    api = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
    setFetcher(async (input, init) => {
      const url = new URL(String(input));
      sent.push(`${url.pathname}${url.search} ${String(init?.body ?? '')}`);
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

  it('code refusé, taps et écrans apparaissent dans le panneau seulement', async () => {
    window.history.pushState({}, '', '/kiosk/retrieve');
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
    fireEvent.change(await screen.findByLabelText('Code de commande'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    fireEvent.change(screen.getByLabelText('Code de commande'), { target: { value: 'PL-0000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await screen.findByText('Code introuvable. Vérifiez et réessayez.');

    fireEvent.click(await screen.findByRole('button', { name: 'Dev' }));
    const summary = await screen.findByText(/Événements d’interaction/);
    const journal = summary.parentElement?.textContent ?? '';
    expect(journal).toContain('codeRejected [retrieve] reason=format');
    expect(journal).toContain('codeRejected [retrieve] reason=server');
    expect(journal).toContain('tap [retrieve]');

    const traffic = sent.join('\n');
    expect(traffic).not.toMatch(
      /codeRejected|missedTap|repeatedTap|disabledTap|scrollReversal|sectionView|quickRemove|screenDwell/,
    );
    expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
  });
});
