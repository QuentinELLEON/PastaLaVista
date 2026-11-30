import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdaptationProvider, useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { useSession } from '../../state/SessionProvider';
import { renderWithSession } from '../../../test/render';
import { NutritionBadge } from '../shared/NutritionBadge';
import { HelpTutorialProvider } from './help/HelpTutorialProvider';
import { KioskLayout } from './KioskLayout';

function KioskStep() {
  const { collector, config } = useAdaptation();
  return (
    <KioskLayout step="choose" nutrition="choice">
      <output data-testid="journey">{config.dialogue.journey}</output>
      <NutritionBadge kcal={420} proteinG={14} />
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
        nutritionChoice: state.nutritionChoice,
        highContrast: false,
        handoverReceived: false,
        draftProblem: 'none',
      }}
    >
      <HelpTutorialProvider>
        <KioskStep />
      </HelpTutorialProvider>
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

    fireEvent.click(screen.getByRole('button', { name: 'Oui, aidez-moi' }));
    expect(screen.getByRole('dialog', { name: 'Que cherchez-vous à faire ?' })).toBeTruthy();
    expect(screen.getByTestId('journey').textContent).toBe('guided');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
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

  it('active la nutrition en mode guidé et laisse le client la masquer', () => {
    renderWithSession(<KioskSession />);
    fireEvent.click(screen.getByRole('button', { name: 'Simuler une difficulté' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, aidez-moi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));

    const toggle = screen.getByRole('switch', { name: 'Afficher kcal et protéines' });
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('420 kcal · 14 g de protéines')).toBeTruthy();
    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByText('420 kcal · 14 g de protéines')).toBeNull();
    expect(screen.getByTestId('journey').textContent).toBe('guided');
  });

  it('l’aide demandée avec « ? » liste les questions sans passer en mode guidé', () => {
    renderWithSession(<KioskSession />);
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, aidez-moi' }));

    expect(screen.getByRole('button', { name: 'Où puis-je payer par carte ?' })).toBeTruthy();
    expect(screen.getByTestId('journey').textContent).toBe('free');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
  });
});
