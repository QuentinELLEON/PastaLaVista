import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DISPLAY_SETTING_NAMES, displaySettingsSchema, LOCALES } from '@pastalavista/shared';
import { renderWithSession } from '../../../test/render';
import { DICTIONARIES } from '../../i18n';
import { useSession } from '../../state/SessionProvider';
import { settingLabelKeys } from './chatAdjustment';
import { ChatPanel } from './ChatPanel';

vi.mock('../../state/CatalogProvider', () => ({ useCatalog: () => ({ byId: new Map() }) }));

/** Réponse du serveur, telle qu'elle arrive : la validation du client est donc traversée. */
function serverReplies(settings: unknown) {
  const reply = {
    intent: 'adjust-display',
    locale: 'fr',
    text: 'Réponse',
    suggestions: [],
    callStaff: false,
    settings,
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(reply), { status: 200 })),
  );
}

function Probe() {
  const { state } = useSession();
  const values = Object.entries(state.display.requested).map(([name, s]) => [
    name,
    s.value,
    s.origin,
  ]);
  return <output>{JSON.stringify({ values, refused: state.display.refused })}</output>;
}

function open() {
  renderWithSession(
    <>
      <ChatPanel
        onAddSuggestion={() => undefined}
        onModifySuggestion={() => undefined}
        onShowMenu={() => undefined}
        onCallStaff={() => undefined}
      />
      <Probe />
    </>,
  );
}

const session = () => JSON.parse(screen.getByRole('status').textContent ?? '');
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

async function say(message: string, answers = 1) {
  fireEvent.change(screen.getByPlaceholderText('Écrivez un message'), {
    target: { value: message },
  });
  click('Envoyer');
  await waitFor(() => expect(screen.getAllByText(/Réponse|Je laisse/)).toHaveLength(answers));
}

afterEach(() => vi.unstubAllGlobals());

describe('ChatPanel : réglages d’affichage', () => {
  it('applique une demande explicite, et « Annuler » revient en arrière', async () => {
    serverReplies({ settings: { highContrast: true }, origin: 'explicit' });
    open();
    await say('plus de contraste');
    expect(session().values).toEqual([['highContrast', true, 'explicit']]);
    click('Annuler');
    expect(session().values).toEqual([]);
    expect(screen.getByText('Changement annulé.')).toBeTruthy();
  });

  it('propose un besoin deviné sans toucher à l’écran avant l’accord', async () => {
    serverReplies({ settings: { textScale: 'large' }, origin: 'inferred' });
    open();
    await say('je n’arrive pas à lire');
    expect(session().values).toEqual([]);
    click('Oui');
    expect(session().values).toEqual([['textScale', 'large', 'accepted']]);
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeTruthy();
  });

  it('un refus vaut pour la session : le réglage n’est plus proposé', async () => {
    serverReplies({ settings: { theme: 'dark' }, origin: 'inferred' });
    open();
    await say('ça m’éblouit');
    click('Non merci');
    expect(session()).toEqual({ values: [], refused: ['theme'] });
    await say('ça m’éblouit', 1);
    await waitFor(() =>
      expect(screen.getByText('Je laisse l’affichage tel qu’il est.')).toBeTruthy(),
    );
    expect(screen.queryByRole('button', { name: 'Oui' })).toBeNull();
  });

  it.each([
    [
      'un champ inconnu dans les réglages',
      { settings: { highContrast: true, color: 'red' }, origin: 'explicit' },
    ],
    [
      'un champ inconnu à côté',
      { settings: { highContrast: true }, origin: 'explicit', now: true },
    ],
    ['une origine inconnue', { settings: { highContrast: true }, origin: 'forced' }],
  ])('reste sans effet avec %s', async (_label, settings) => {
    serverReplies(settings);
    open();
    await say('bonjour');
    expect(session().values).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Annuler' })).toBeNull();
  });
});

describe('libellés des réglages', () => {
  it('existent dans les trois langues pour chaque valeur possible', () => {
    const shape = displaySettingsSchema.shape;
    for (const name of DISPLAY_SETTING_NAMES) {
      const inner = shape[name].unwrap();
      const values = 'options' in inner ? inner.options : [true, false];
      for (const value of values) {
        const [key] = settingLabelKeys({ [name]: value });
        for (const locale of LOCALES) {
          expect(DICTIONARIES[locale][key!], `${locale}:${key}`).toBeTruthy();
        }
      }
    }
  });
});

describe('ChatPanel : conversation et retrait', () => {
  function Cart() {
    const { state, dispatch } = useSession();
    return (
      <>
        <button
          type="button"
          onClick={() =>
            dispatch({
              type: 'addLine',
              line: { id: 'l1', productId: 'drink-eau', quantity: 1, extraXl: false, options: [] },
            })
          }
        >
          remplir
        </button>
        <span data-testid="cart">{state.cart.length}</span>
      </>
    );
  }

  const bodies: unknown[] = [];
  beforeEach(() => {
    bodies.length = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        bodies.push(JSON.parse(init.body as string));
        const reply = {
          intent: 'remove-from-order',
          locale: 'fr',
          text: 'Réponse',
          suggestions: [],
          callStaff: false,
          conversationId: 'conversation-1',
          remove: { productIds: ['drink-eau'] },
        };
        return new Response(JSON.stringify(reply), { status: 200 });
      }),
    );
  });

  function openWithCart() {
    renderWithSession(
      <>
        <ChatPanel
          onAddSuggestion={() => undefined}
          onModifySuggestion={() => undefined}
          onShowMenu={() => undefined}
          onCallStaff={() => undefined}
        />
        <Cart />
      </>,
    );
  }

  it('ne retire rien du panier avant la confirmation', async () => {
    openWithCart();
    click('remplir');
    await say('enlève la boisson');
    expect(screen.getByTestId('cart').textContent).toBe('1');
    click('Retirer');
    expect(screen.getByTestId('cart').textContent).toBe('0');
    expect(screen.getByText('Retiré de votre commande.')).toBeTruthy();
  });

  it('renvoie l’identifiant de conversation, et dit quand il n’y a rien à retirer', async () => {
    openWithCart();
    fireEvent.change(screen.getByPlaceholderText('Écrivez un message'), {
      target: { value: 'enlève la boisson' },
    });
    click('Envoyer');
    await waitFor(() =>
      expect(screen.getByText('Il n’y a rien de tel dans votre commande.')).toBeTruthy(),
    );
    fireEvent.change(screen.getByPlaceholderText('Écrivez un message'), {
      target: { value: 'bonjour' },
    });
    click('Envoyer');
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[0]).not.toHaveProperty('conversationId');
    expect(bodies[1]).toMatchObject({ conversationId: 'conversation-1' });
  });
});
