import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdaptationProvider, useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { useSession } from '../../state/SessionProvider';
import { renderWithSession } from '../../../test/render';
import { KioskLayout } from './KioskLayout';

function KioskStep() {
  const { collector, config } = useAdaptation();
  return (
    <KioskLayout step="choose">
      <output data-testid="journey">{config.dialogue.journey}</output>
      <input aria-label="Code de commande" defaultValue="PL-4821" />
      <button
        type="button"
        onClick={() =>
          collector.inject({
            backAndForth: THRESHOLDS.backAndForth.saturationCount,
            missedTaps: THRESHOLDS.missedTaps.saturationCount,
          })
        }
      >
        Simuler une difficulté
      </button>
    </KioskLayout>
  );
}

function KioskSession() {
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
        highContrast: false,
        handoverReceived: false,
        draftProblem: 'none',
      }}
    >
      <KioskStep />
    </AdaptationProvider>
  );
}

describe('Offre de guidage à la borne', () => {
  const prototype = HTMLDialogElement.prototype;
  const originalShowModal = prototype.showModal;
  const originalClose = prototype.close;
  beforeEach(() => {
    prototype.showModal = function () {
      this.open = true;
    };
    prototype.close = function () {
      this.open = false;
    };
  });
  afterEach(() => {
    prototype.showModal = originalShowModal;
    prototype.close = originalClose;
  });

  it('ouvre le pop-up dès la difficulté et conserve la saisie après acceptation', () => {
    renderWithSession(<KioskSession />);
    fireEvent.click(screen.getByRole('button', { name: 'Simuler une difficulté' }));
    expect(screen.getByRole('dialog', { name: 'Besoin d’aide ?' })).toBeTruthy();
    expect(screen.getByTestId('journey').textContent).toBe('free');

    fireEvent.click(screen.getByRole('button', { name: 'Oui, des conseils' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('journey').textContent).toBe('guided');
    expect(
      (screen.getByRole('textbox', { name: 'Code de commande' }) as HTMLInputElement).value,
    ).toBe('PL-4821');
  });

  it('ferme le pop-up et respecte le refus jusqu’à la fin de la session', () => {
    renderWithSession(<KioskSession />);
    const trigger = screen.getByRole('button', { name: 'Simuler une difficulté' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Non merci' }));
    fireEvent.click(trigger);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('journey').textContent).toBe('free');
  });
});
