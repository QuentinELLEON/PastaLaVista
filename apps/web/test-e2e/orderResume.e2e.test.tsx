import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { KitchenTicketDto } from '@pastalavista/shared';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';

/** Reprise à la borne de la commande en cours : jamais de panier effacé sans accord. */
describe('commande en cours : reprise à la borne et rappel sur smartphone', () => {
  let api: FastifyInstance;
  let retrievals = 0;

  beforeEach(async () => {
    retrievals = 0;
    window.sessionStorage.clear();
    const container = createContainer({
      policy: { ttlMinutes: 30, loginSessionTtlSeconds: 120, mockAuthEnabled: true },
    });
    api = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
    setFetcher(async (input, init) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/order-drafts/retrieve')) retrievals += 1;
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
  const press = async (name: string | RegExp) =>
    fireEvent.click(await screen.findByRole('button', { name }));

  /** Commande préparée par un invité, comme le ferait son smartphone. */
  async function preparePhoneOrder(): Promise<string> {
    const response = await api.inject({
      method: 'POST',
      url: '/api/v1/order-drafts',
      payload: {
        origin: 'smartphone',
        mode: 'dine-in',
        locale: 'fr',
        lines: [{ productId: 'comp-veggie', quantity: 1 }],
      },
    });
    return response.json().draft.code as string;
  }

  /** La borne a déjà un panier (La Classique), puis le client saisit le code de son téléphone. */
  async function enterCodeWithBasket(code: string) {
    openApp('/kiosk');
    await press('Français');
    await press('Continuer');
    await press('Sur place');
    await press(/La Classique/);
    await press('Changer de langue');
    await press('Retour');
    await press('Payer');
    await press('Terminer une autre commande du téléphone ?');
    fireEvent.change(await screen.findByLabelText('Code de commande'), { target: { value: code } });
    await press('Valider');
    await screen.findByRole('alertdialog', { name: 'Cette borne a déjà un panier' });
  }

  async function payAndReadKitchen(): Promise<KitchenTicketDto[]> {
    await press('Payer');
    await screen.findByText(/^A0[0-9]{2}$/);
    return (await api.inject({ method: 'GET', url: '/api/v1/kitchen/tickets' })).json().tickets;
  }

  it('annuler ne change rien : panier intact et commande non récupérée', async () => {
    const code = await preparePhoneOrder();
    await enterCodeWithBasket(code);
    expect(retrievals).toBe(0);

    await press('Annuler');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(retrievals).toBe(0);
    const kitchen = await api.inject({ method: 'GET', url: '/api/v1/kitchen/tickets' });
    expect(kitchen.json().tickets).toHaveLength(0);
  });

  it('ajouter : une seule commande payée, avec les deux paniers', async () => {
    const code = await preparePhoneOrder();
    await enterCodeWithBasket(code);
    await press('Ajouter à ce panier');
    await screen.findByRole('heading', { name: 'Votre commande en cours' });
    expect(screen.getByText(/19,50/, { selector: 'b' })).not.toBeNull();

    const tickets = await payAndReadKitchen();
    expect(tickets).toHaveLength(1);
    expect(tickets[0]!.lines.map((line) => line.productId).sort()).toEqual([
      'comp-classique',
      'comp-veggie',
    ]);
  });

  it('remplacer : seule la commande du téléphone est payée', async () => {
    const code = await preparePhoneOrder();
    await enterCodeWithBasket(code);
    await press('Remplacer ce panier');
    await screen.findByRole('heading', { name: 'Votre commande en cours' });

    const tickets = await payAndReadKitchen();
    expect(tickets[0]!.lines.map((line) => line.productId)).toEqual(['comp-veggie']);
  });

  it('ouvert par erreur depuis l’accueil, l’écran de récupération se quitte par « Retour »', async () => {
    openApp('/kiosk');
    await press('Français');
    await press('Continuer');
    await press('Terminer ma commande du téléphone');
    await screen.findByLabelText('Code de commande');
    await press('Retour');

    await screen.findByRole('heading', { name: 'Où mangez-vous ?' });
    expect(retrievals).toBe(0);
  });

  it('sans écran précédent, « Retour » ramène à l’accueil', async () => {
    openApp('/kiosk/retrieve');
    await press('Retour');
    await screen.findByRole('heading', { name: 'Où mangez-vous ?' });
  });

  it('avec un panier vide, la reprise est directe et propose d’ajouter autre chose', async () => {
    const code = await preparePhoneOrder();
    openApp('/kiosk/retrieve');
    fireEvent.change(await screen.findByLabelText('Code de commande'), { target: { value: code } });
    await press('Valider');
    await screen.findByRole('heading', { name: 'Votre commande en cours' });
    expect(screen.queryByRole('alertdialog')).toBeNull();

    await press('Ajouter autre chose');
    await screen.findByText('Ma commande · 1 article(s)');
  });

  it('smartphone : la commande en cours précède l’habituelle, puis disparaît une fois payée', async () => {
    const phone = openApp('/m');
    await press('Se connecter comme Jérémy');
    await press('Commander en 1 touche');
    await press('Obtenir mon QR code');
    const codeNode = await screen.findByLabelText(/Code de commande PL-[0-9]{4}/);
    const code = /PL-[0-9]{4}/.exec(codeNode.getAttribute('aria-label') ?? '')![0];
    phone.unmount();

    const home = openApp('/m');
    const inProgress = await screen.findByRole('region', { name: 'Votre commande en cours' });
    const usual = screen.getByRole('region', { name: 'Votre habituelle' });
    expect(inProgress.compareDocumentPosition(usual) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(
      0,
    );
    expect(within(inProgress).queryByText(/kcal · /)).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Afficher kcal et protéines' }));
    expect(within(inProgress).getByText(/Total de la commande · .*kcal/)).toBeTruthy();
    home.unmount();

    const retrieved = await api.inject({
      method: 'POST',
      url: '/api/v1/order-drafts/retrieve',
      payload: { kioskId: 'kiosk-01', code },
    });
    const { draft, token } = retrieved.json();
    await api.inject({
      method: 'POST',
      url: `/api/v1/order-drafts/${draft.id}/pay`,
      headers: { 'x-draft-token': token },
      payload: { kioskId: 'kiosk-01', method: 'card' },
    });

    openApp('/m');
    await screen.findByRole('region', { name: 'Votre habituelle' });
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Votre commande en cours' })).toBeNull(),
    );
  });
});
