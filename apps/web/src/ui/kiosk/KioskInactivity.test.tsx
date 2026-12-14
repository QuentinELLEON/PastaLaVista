import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdaptationProvider } from '../../adaptation/provider/AdaptationProvider';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import type { OrderLine } from '@pastalavista/shared';
import { SessionProvider, useSession } from '../../state/SessionProvider';
import {
  INITIAL_DISPLAY,
  applyRequest,
  requestedSettings,
} from '../../domain/session/displaySettings';
import type { SessionState } from '../../domain/session/session';
import { renderWithSession } from '../../../test/render';
import { HelpTutorialProvider } from './help/HelpTutorialProvider';
import { KioskLayout } from './KioskLayout';
import { KIOSK_PATHS } from './kioskPaths';

const CART: OrderLine[] = [
  { id: 'l1', productId: 'pasta-penne', quantity: 1, extraXl: false, options: [] },
];

function KioskWithCart() {
  const { state } = useSession();
  return (
    <AdaptationProvider
      inputs={{
        device: 'kiosk',
        language: state.language,
        customerId: null,
        customerOrderCount: 0,
        helpAnswer: state.helpAnswer,
        helpRequested: state.helpRequested,
        nutritionChoice: requestedSettings(state.display).showNutrition ?? null,
        highContrast: false,
        handoverReceived: false,
        draftProblem: 'none',
      }}
    >
      <HelpTutorialProvider>
        <KioskLayout step="choose">
          <output data-testid="cart-size">{state.cart.length}</output>
        </KioskLayout>
      </HelpTutorialProvider>
    </AdaptationProvider>
  );
}

const warning = () => screen.queryByRole('alertdialog', { name: 'Êtes-vous toujours là ?' });

describe('Inactivité de la borne avec un panier (L26)', () => {
  const { standardMs, warningMs } = THRESHOLDS.inactivity;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => vi.useRealTimers());

  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('n’avertit pas avant 60 s, même avec un panier', () => {
    renderWithSession(<KioskWithCart />, { cart: CART });
    wait(standardMs - 1);
    expect(warning()).toBeNull();
    wait(1);
    expect(warning()).not.toBeNull();
    expect(
      screen.getByText(`La commande sera remise à zéro dans ${warningMs / 1000} s.`),
    ).toBeTruthy();
  });

  it('« Je suis là » garde le panier et relance un délai complet', () => {
    renderWithSession(<KioskWithCart />, { cart: CART });
    wait(standardMs + warningMs - 6000);
    fireEvent.click(screen.getByRole('button', { name: 'Je suis là' }));
    expect(warning()).toBeNull();
    wait(standardMs - 1);
    expect(warning()).toBeNull();
    wait(1);
    expect(
      screen.getByText(`La commande sera remise à zéro dans ${warningMs / 1000} s.`),
    ).toBeTruthy();
    expect(screen.getByTestId('cart-size').textContent).toBe('1');
  });

  it('avertit aussi sur l’écran d’accueil quand un réglage a été demandé', () => {
    const onStartScreen = (initial: Partial<SessionState>) =>
      render(
        <MemoryRouter initialEntries={[KIOSK_PATHS.start]}>
          <SessionProvider initial={initial}>
            <KioskWithCart />
          </SessionProvider>
        </MemoryRouter>,
      );
    const untouched = onStartScreen({});
    wait(standardMs);
    expect(warning()).toBeNull();
    untouched.unmount();

    onStartScreen({
      display: applyRequest(INITIAL_DISPLAY, {
        settings: { density: 'comfortable' },
        origin: 'accepted',
      }),
    });
    wait(standardMs);
    expect(warning()).not.toBeNull();
  });
});
