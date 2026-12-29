import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createContainer } from '../../api/src/composition-root';
import { buildApp } from '../../api/src/http/app';
import { App } from '../src/App';
import { setFetcher } from '../src/services/apiClient';
import { turnNutritionOnFromHelp } from './nutritionHelp';

/**
 * Parcours de bout en bout, SANS réseau ni navigateur : l'application React complète est rendue
 * et ses appels HTTP sont servis par la vraie API (Fastify, services, dépôts en mémoire) via inject().
 * Smartphone : Jérémy se connecte, commande son habituelle, obtient son QR code et son code.
 * Borne : il saisit le code, retrouve sa commande, paie ; la cuisine reçoit le ticket.
 */
describe('parcours complet smartphone -> borne (React + API réelle)', () => {
  let api: FastifyInstance;
  let requestBodies: string[];

  beforeEach(async () => {
    window.sessionStorage.clear();
    requestBodies = [];
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    const container = createContainer({
      policy: { ttlMinutes: 30, loginSessionTtlSeconds: 120, mockAuthEnabled: true },
    });
    api = await buildApp(container, { corsOrigins: [], logLevel: 'silent' });
    setFetcher(async (input, init) => {
      const url = new URL(String(input));
      if (typeof init?.body === 'string') requestBodies.push(init.body);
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
    return render(
      <BrowserRouter>
        <App />
      </BrowserRouter>,
    );
  }

  const nutritionName = 'Afficher kcal et protéines';
  const nutritionLine = /kcal · /;

  it('active puis désactive le mode protéines sans envoyer cette préférence dans le brouillon', async () => {
    openApp('/m/menu');
    // Sans profil nutrition, le mode protéines est dans l'aide « ? » (L32)
    expect(await screen.findByRole('button', { name: 'Ajouter La Classique' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mode protéines' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    const mode = await screen.findByRole('button', { name: 'Mode protéines' });
    const names = () =>
      [...document.querySelectorAll('.p-list .p-row__name')].map((row) => row.textContent);
    const original = names();
    fireEvent.click(mode);
    expect(names()[0]).toBe('La Protéinée');
    expect(screen.getAllByText(/g de protéines · .* kcal/).length).toBeGreaterThan(0);
    fireEvent.click(mode);
    expect(names()).toEqual(original);
    fireEvent.click(mode);
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter La Classique' }));
    fireEvent.click(screen.getByRole('button', { name: /Voir ma commande · 1/ }));
    const supplement = await screen.findByRole('region', { name: 'Plus de protéines ?' });
    expect(within(supplement).getByText('Poulet grillé')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Obtenir mon QR code' }));
    await screen.findByLabelText(/Code de commande PL-[0-9]{4}/);
    expect(requestBodies.join('\n')).not.toMatch(/proteinMode|affinity|tendency/);
    expect(window.sessionStorage.getItem('plv.phone.session')).not.toMatch(
      /proteinMode|affinity|tendency/,
    );
  });

  async function avoidGluten() {
    fireEvent.click(screen.getByRole('button', { name: 'Allergènes et régimes' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Gluten' }));
    fireEvent.click(screen.getByRole('button', { name: /Terminé/ }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }

  it('signale et confirme l’ajout puis le paiement d’un plat exclu repris du téléphone', async () => {
    const phone = openApp('/m/menu');
    await screen.findByRole('button', { name: 'Ajouter La Classique' });
    // « Pour vous » ne suggère jamais un plat exclu (D9) : il reste signalé dans sa rubrique
    fireEvent.click(screen.getByRole('button', { name: 'Populaires' }));
    const dish = screen.getByRole('button', { name: 'Ajouter La Classique' });
    await avoidGluten();
    expect(screen.getAllByText('Contient un allergène évité').length).toBeGreaterThan(0);
    fireEvent.click(dish);
    const confirm = await screen.findByRole('dialog', { name: 'Vérifiez ce produit' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Retour' }));
    expect(screen.getByRole('button', { name: /Voir ma commande · 0/ })).toHaveProperty(
      'disabled',
      true,
    );
    fireEvent.click(dish);
    fireEvent.click(screen.getByRole('button', { name: 'Continuer quand même' }));
    fireEvent.click(screen.getByRole('button', { name: /Voir ma commande · 1/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Obtenir mon QR code' }));
    const ticket = await screen.findByLabelText(/Code de commande PL-[0-9]{4}/);
    const code = ticket.getAttribute('aria-label')?.match(/PL-[0-9]{4}/)?.[0];
    expect(code).toBeDefined();
    expect(window.sessionStorage.getItem('plv.phone.session')).not.toMatch(
      /dietaryFilters|avoidedAllergens/,
    );
    phone.unmount();

    openApp('/kiosk/retrieve');
    fireEvent.change(await screen.findByLabelText('Code de commande'), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await screen.findByText(/Votre commande vient de votre téléphone/);
    await avoidGluten();
    fireEvent.click(screen.getByRole('button', { name: 'Payer' }));
    const payment = await screen.findByRole('dialog', {
      name: 'Vérifiez votre commande avant de payer',
    });
    expect(within(payment).getByText(/La Classique/)).toBeTruthy();
    expect(within(payment).getByRole('button', { name: 'Demander à un employé' })).toBeTruthy();
    expect((await api.inject({ url: '/api/v1/kitchen/tickets' })).json().tickets).toHaveLength(0);
    fireEvent.click(within(payment).getByRole('button', { name: 'Payer quand même' }));
    await screen.findByText(/^A0[0-9]{2}$/);
    expect(requestBodies.join('\n')).not.toMatch(/dietaryFilters|avoidedAllergens|gluten/i);
  });

  it('retire les propositions incompatibles de l’assistant sans lui transmettre le filtre', async () => {
    openApp('/m/chat');
    const message = await screen.findByRole('textbox', { name: 'Écrivez un message' });
    await avoidGluten();
    fireEvent.change(message, { target: { value: 'beaucoup de protéines' } });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    await screen.findByText(/Les suggestions disponibles ne respectent pas vos filtres/);
    expect(screen.queryAllByRole('button', { name: /Ajouter à/ })).toHaveLength(0);
    expect(requestBodies.join('\n')).not.toMatch(/dietaryFilters|avoidedAllergens|gluten/i);
  });

  it.each([
    ['/kiosk/compose', 'Étape suivante'],
    ['/m/compose', 'Suivant'],
  ])('applique le choix nutritionnel à chaque étape de %s', async (path, next) => {
    openApp(path);
    const penne = await screen.findByRole('button', { name: /Penne/ });
    // Client sans profil nutrition : rien en tête (L32), l'interrupteur est dans l'aide « ? »
    expect(screen.queryByRole('switch', { name: nutritionName })).toBeNull();
    expect(screen.queryAllByText(nutritionLine)).toHaveLength(0);

    fireEvent.click(penne);
    await turnNutritionOnFromHelp();
    expect(screen.getAllByText('630 kcal · 21 g de protéines').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('switch', { name: nutritionName }));
    fireEvent.click(screen.getByRole('button', { name: next }));
    expect(screen.queryAllByText(nutritionLine)).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Tomate basilic/ }));
    fireEvent.click(screen.getByRole('button', { name: next }));
    expect(screen.getByRole('switch', { name: nutritionName }).getAttribute('aria-checked')).toBe(
      'false',
    );
    expect(screen.queryAllByText(nutritionLine)).toHaveLength(0);
    fireEvent.click(screen.getByRole('switch', { name: nutritionName }));
    expect(screen.getByText('165 kcal · 31 g de protéines')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: next }));
    expect(screen.getByText('40 kcal · 4 g de protéines')).toBeTruthy();
  });

  it('depuis « ? », compare les protéines et efface le choix quand la borne revient à l’accueil', async () => {
    openApp('/kiosk/menu');
    fireEvent.click(await screen.findByRole('button', { name: 'Aide' }));
    let dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('switch', { name: nutritionName }).getAttribute('aria-checked')).toBe(
      'false',
    );
    fireEvent.click(dialog.getByRole('button', { name: 'Oui, aidez-moi' }));
    dialog = within(screen.getByRole('dialog'));
    fireEvent.click(dialog.getByRole('button', { name: 'Comment comparer les protéines ?' }));
    expect(await screen.findByText('165 kcal · 31 g de protéines')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à ma commande' }));
    expect(
      (await screen.findByRole('switch', { name: nutritionName })).getAttribute('aria-checked'),
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Sur place' }));
    // Nouvelle session : ni choix kcal ni interrupteur en tête
    await screen.findByRole('button', { name: /La Classique/ });
    expect(screen.queryByRole('switch', { name: nutritionName })).toBeNull();
    expect(screen.queryAllByText(nutritionLine)).toHaveLength(0);
  });

  it('affiche toutes les boissons depuis le menu du smartphone', async () => {
    openApp('/m/menu');
    fireEvent.click(await screen.findByRole('button', { name: 'Boissons' }));
    expect(screen.queryAllByText(nutritionLine)).toHaveLength(0);
    await turnNutritionOnFromHelp();
    expect(screen.getAllByText(nutritionLine)).toHaveLength(3);
  });

  it('applique aussi le choix aux plats proposés par l’assistant du smartphone', async () => {
    openApp('/m/chat');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Écrivez un message' }), {
      target: { value: 'beaucoup de protéines' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    const suggestions = await screen.findAllByRole('button', { name: /Ajouter à/ });
    expect(screen.queryAllByText(nutritionLine)).toHaveLength(0);
    await turnNutritionOnFromHelp();
    expect(screen.getAllByText(nutritionLine)).toHaveLength(suggestions.length);
  });

  it('Jérémy prépare sur son smartphone puis finit à la borne avec son code', async () => {
    // --- Smartphone ---
    const phone = openApp('/m');
    fireEvent.click(await screen.findByRole('button', { name: 'Se connecter comme Jérémy' }));
    const usual = await screen.findByRole('button', { name: 'Commander en 1 touche' });
    await turnNutritionOnFromHelp();
    expect(screen.getAllByText(nutritionLine).length).toBeGreaterThan(0);
    fireEvent.click(usual);
    const generateQr = await screen.findByRole('button', { name: 'Obtenir mon QR code' });
    expect(screen.getByText(/^Total de la commande · .*kcal/)).toBeTruthy();
    fireEvent.click(generateQr);
    const codeNode = await screen.findByLabelText(/Code de commande PL-[0-9]{4}/);
    const code = /PL-[0-9]{4}/.exec(codeNode.getAttribute('aria-label') ?? '')?.[0];
    expect(code).toBeDefined();
    // Aucun paiement n'est proposé sur le smartphone
    expect(screen.queryByRole('button', { name: /^Payer$/ })).toBeNull();
    phone.unmount();

    // Rien en cuisine avant le paiement
    const before = await api.inject({ method: 'GET', url: '/api/v1/kitchen/tickets' });
    expect(before.json().tickets).toHaveLength(0);

    // --- Borne : saisie du code (téléphone déchargé) ---
    openApp('/kiosk/retrieve');
    fireEvent.change(await screen.findByLabelText('Code de commande'), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByRole('heading', { name: 'Votre commande en cours' })).not.toBeNull();
    expect(screen.getByText(/Préparée sur votre téléphone à .*Pas encore payée/)).not.toBeNull();
    expect(screen.getByText(code!, { selector: 'b' })).not.toBeNull();
    expect(screen.getByText('Jérémy M.')).not.toBeNull();
    expect(screen.getByText('Carte •••• 4242')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Payer' }));
    expect(await screen.findByText(/^A0[0-9]{2}$/)).not.toBeNull();

    await waitFor(async () => {
      const after = await api.inject({ method: 'GET', url: '/api/v1/kitchen/tickets' });
      expect(after.json().tickets).toHaveLength(1);
    });
  });

  it('un code expiré ou inconnu affiche un message explicite et propose de recommencer', async () => {
    openApp('/kiosk/retrieve');
    fireEvent.change(await screen.findByLabelText('Code de commande'), {
      target: { value: 'PL-0000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText('Code introuvable. Vérifiez et réessayez.')).not.toBeNull();
  });

  it('transfère une assiette avant de l’ajouter au panier puis permet de la modifier', async () => {
    const phone = openApp('/m/compose');
    fireEvent.click(await screen.findByRole('button', { name: /Penne/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    expect(await screen.findByRole('heading', { name: 'Choisissez votre sauce' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Terminer mon assiette à la borne' }));
    const codeNode = await screen.findByLabelText(/Code de commande PL-[0-9]{4}/);
    const code = /PL-[0-9]{4}/.exec(codeNode.getAttribute('aria-label') ?? '')?.[0];
    expect(code).toBeDefined();
    phone.unmount();

    openApp('/kiosk/retrieve');
    fireEvent.change(await screen.findByLabelText('Code de commande'), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByRole('heading', { name: 'Choisissez votre sauce' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Payer' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Tomate basilic/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter à ma commande' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Modifier Penne' }));
    fireEvent.click(await screen.findByRole('button', { name: /Tagliatelle/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler les modifications' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Modifier Penne' }));
    fireEvent.click(await screen.findByRole('button', { name: /Tagliatelle/ }));
    for (let step = 0; step < 3; step += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));
    expect(await screen.findByRole('button', { name: 'Modifier Tagliatelle' })).not.toBeNull();
    expect((await api.inject('/api/v1/kitchen/tickets')).json().tickets).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Payer' }));
    expect(await screen.findByText(/^A0[0-9]{2}$/)).not.toBeNull();
    const { tickets } = (await api.inject('/api/v1/kitchen/tickets')).json();
    expect(tickets).toHaveLength(1);
    expect(tickets[0].lines[0].productId).toBe('pasta-tagliatelle');
  }, 15_000);

  it('le QR de commande ouvre le paiement depuis l’écran initial de la borne', async () => {
    const guestDraft = await api.inject({
      method: 'POST',
      url: '/api/v1/order-drafts',
      payload: {
        origin: 'smartphone',
        mode: 'dine-in',
        locale: 'fr',
        lines: [{ productId: 'comp-classique', quantity: 1 }],
      },
    });
    const { token } = guestDraft.json();
    openApp(`/kiosk?token=${encodeURIComponent(token)}`);
    expect(await screen.findByRole('heading', { name: 'Votre commande en cours' })).not.toBeNull();
    expect(window.location.search).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Payer' }));
    expect(await screen.findByText(/^A0[0-9]{2}$/)).not.toBeNull();
  }, 15_000);

  it('reconnaît le client dès le premier écran puis efface son profil en fin de session', async () => {
    openApp('/kiosk');
    await screen.findByRole('img', { name: 'Déjà client ?' });
    fireEvent.click(screen.getByRole('button', { name: 'Prototype : toucher pour simuler' }));
    expect(await screen.findByText('Jérémy M.', {}, { timeout: 6000 })).not.toBeNull();
    expect(window.location.pathname).toBe('/kiosk');
    fireEvent.click(await screen.findByRole('button', { name: 'Sur place' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
    expect(await screen.findByRole('heading', { name: 'Où mangez-vous ?' })).not.toBeNull();
    expect(screen.queryByText('Jérémy M.')).toBeNull();
  }, 15_000);

  it('parcours standard à la borne sans rien avoir préparé : composer, payer, numéro de commande', async () => {
    openApp('/kiosk');
    fireEvent.click(await screen.findByRole('button', { name: 'Sur place' }));
    fireEvent.click(await screen.findByRole('button', { name: /Composer mon assiette/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Penne/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.click(await screen.findByRole('button', { name: /Tomate basilic/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Ajouter une portion de Poulet grillé' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter à ma commande' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Payer' }));
    // Récapitulatif : 11,00 € (Penne + tomate basilic + poulet grillé)
    expect((await screen.findAllByText(/11,00/)).length).toBeGreaterThan(0);
    await turnNutritionOnFromHelp();
    expect(screen.getByText('Total de la commande · 665 kcal · 47 g de protéines')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Payer' }));
    expect(await screen.findByText(/^A0[0-9]{2}$/)).not.toBeNull();
  });

  it('changer de langue en cours de commande garde le panier ; « Retour » annule le choix', async () => {
    openApp('/kiosk');
    fireEvent.click(await screen.findByRole('button', { name: 'Sur place' }));
    fireEvent.click(await screen.findByRole('button', { name: /La Classique/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Changer de langue' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Русский' }));
    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
    expect(await screen.findByText('Ma commande · 1 article')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByRole('heading', { name: 'Où mangez-vous ?' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Retour' })).toBeNull();
  });

  it('écran d’attente : un francophone arrive au menu en un appui', async () => {
    openApp('/kiosk');
    expect(
      (await screen.findByRole('button', { name: 'Français' })).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Sur place' }));
    expect(await screen.findByText('Ma commande · 0 article')).not.toBeNull();
    expect(window.location.pathname).toBe('/kiosk/menu');
  });

  it('écran d’attente : un drapeau change la langue tout de suite, puis le concept est présenté (RU3)', async () => {
    openApp('/kiosk');
    fireEvent.click(await screen.findByRole('button', { name: 'English' }));
    expect(await screen.findByRole('heading', { name: 'Where will you eat?' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Eat in' }));
    expect(await screen.findByRole('heading', { name: 'Welcome to PastaLaVista' })).not.toBeNull();

    // « Retour » ramène à l'écran d'attente, où le drapeau français rétablit la langue
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Français' }));
    expect(await screen.findByRole('heading', { name: 'Où mangez-vous ?' })).not.toBeNull();
  });

  it('l’ancien écran de langue, ouvert directement, ramène à l’écran d’attente', async () => {
    openApp('/kiosk/language');
    expect(await screen.findByRole('heading', { name: 'Où mangez-vous ?' })).not.toBeNull();
    expect(window.location.pathname).toBe('/kiosk');
  });

  it('aide « ? » : le tutoriel montre le paiement puis ramène à l’assiette intacte', async () => {
    openApp('/kiosk/compose');
    fireEvent.click(await screen.findByRole('button', { name: /Penne/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, aidez-moi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Où puis-je payer par carte ?' }));
    expect(await screen.findByText(/Au moment de payer/)).not.toBeNull();
    expect(document.querySelector('.kiosk[data-help-preview]')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Revenir à ma commande' }));
    expect(
      (await screen.findByRole('button', { name: /Penne/ })).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.queryByText(/Au moment de payer/)).toBeNull();
    expect(document.querySelector('.kiosk[data-help-topic]')).toBeNull();
  });

  it('Jérémy recommande un favori et « Retour » ramène à la liste', async () => {
    openApp('/kiosk');
    // Le bouton de simulation du scan n'est actif qu'une fois la session de connexion créée
    await screen.findByRole('img', { name: 'Déjà client ?' });
    fireEvent.click(screen.getByRole('button', { name: 'Prototype : toucher pour simuler' }));
    const favorites = await screen.findByRole('button', { name: 'Mes favoris' }, { timeout: 5000 });
    await turnNutritionOnFromHelp();
    fireEvent.click(favorites);
    fireEvent.click(await screen.findByRole('tab', { name: 'Les plus commandés' }));
    const reorder = await screen.findAllByRole('button', { name: /^Commander à nouveau : / });
    expect(reorder.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Commander à nouveau : Penne · 3 commandes',
      'Commander à nouveau : La Protéinée · 1 commande',
      'Commander à nouveau : La Classique · 1 commande',
    ]);
    for (const favorite of within(screen.getByRole('tabpanel')).getAllByRole('listitem')) {
      expect(within(favorite).getByText(nutritionLine)).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('tab', { name: 'Déjà commandés' }));
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(5);

    fireEvent.click(screen.getByRole('tab', { name: 'Les plus commandés' }));
    fireEvent.click(
      screen.getAllByRole('button', { name: /^Commander à nouveau : La Protéinée/ })[0]!,
    );
    expect((await screen.findAllByText(/13,00/)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(await screen.findByRole('tablist')).not.toBeNull();
  }, 15_000);

  it('retrouve un favori choisi sur le smartphone et peut le retirer depuis la borne', async () => {
    const phone = openApp('/m');
    fireEvent.click(await screen.findByRole('button', { name: 'Se connecter comme Jérémy' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter La Classique' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mes favoris' }));
    fireEvent.click(await screen.findByRole('tab', { name: 'Déjà commandés' }));
    const stars = await screen.findAllByRole('button', { name: 'Favori : Penne' });
    await waitFor(() => expect(stars[0]).toHaveProperty('disabled', false));
    fireEvent.click(stars[0]!);
    await waitFor(() => expect(stars[0]?.getAttribute('aria-pressed')).toBe('true'));
    fireEvent.click(screen.getByRole('tab', { name: 'Favoris choisis' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Commander à nouveau' }));
    expect(await screen.findByRole('region', { name: 'La Classique' })).not.toBeNull();
    expect(await screen.findByRole('region', { name: 'Penne' })).not.toBeNull();
    phone.unmount();

    openApp('/kiosk');
    await screen.findByRole('img', { name: 'Déjà client ?' });
    fireEvent.click(screen.getByRole('button', { name: 'Prototype : toucher pour simuler' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mes favoris' }, { timeout: 6000 }));
    const favorite = await screen.findByRole('button', { name: 'Favori : Penne' });
    expect(favorite.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(favorite);
    expect(await screen.findByText(/Ajoutez un plat avec l’étoile/)).not.toBeNull();
  }, 20_000);
});
