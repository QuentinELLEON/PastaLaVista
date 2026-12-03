import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdaptationProvider } from '../../adaptation/provider/AdaptationProvider';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import type { OrderLine } from '@pastalavista/shared';
import { useSession } from '../../state/SessionProvider';
import { renderWithSession } from '../../../test/render';
import { HelpTutorialProvider } from './help/HelpTutorialProvider';
import { KioskLayout } from './KioskLayout';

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
        nutritionChoice: state.nutritionChoice,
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
});
