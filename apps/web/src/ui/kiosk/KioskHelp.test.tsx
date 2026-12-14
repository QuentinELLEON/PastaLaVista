import { useState, type ReactNode } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdaptationProvider, useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { useSession } from '../../state/SessionProvider';
import { requestedSettings } from '../../domain/session/displaySettings';
import { catalog } from '../../../test/catalogFixture';
import { renderWithSession } from '../../../test/render';
import type { DietaryFilters } from '../../shared/dietary';
import { DietaryConfirmationProvider, useDietaryGuard } from '../shared/DietaryConfirmation';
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

function KioskProviders({ children }: { children: ReactNode }) {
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
      <HelpTutorialProvider>{children}</HelpTutorialProvider>
    </AdaptationProvider>
  );
}

function KioskSession() {
  return (
    <KioskProviders>
      <KioskStep />
    </KioskProviders>
  );
}

describe('Offre de guidage à la borne', () => {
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

/** Enfant direct du cadre `.kiosk` qui contient l'élément : c'est lui que la boîte rend inerte. */
function frameChildOf(element: HTMLElement): HTMLElement {
  const frame = element.closest('.kiosk');
  const child = Array.from(frame?.children ?? []).find((zone) => zone.contains(element));
  if (!(child instanceof HTMLElement)) throw new Error('Élément hors du cadre de la borne');
  return child;
}

describe('Aide contenue dans le cadre de la borne', () => {
  it('rend la boîte dans .kiosk, y place le focus et rend le reste inerte', () => {
    renderWithSession(<KioskSession />);
    const helpButton = screen.getByRole('button', { name: 'Aide' });
    helpButton.focus();
    fireEvent.click(helpButton);

    const dialog = screen.getByRole('dialog', { name: 'Besoin d’aide ?' });
    expect(dialog.closest('.kiosk')).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Non merci' }));
    expect(frameChildOf(helpButton).inert).toBe(true);
    expect(frameChildOf(dialog).inert).toBeFalsy();
  });

  it('se ferme avec Échap et rend le focus au bouton d’origine', () => {
    renderWithSession(<KioskSession />);
    const helpButton = screen.getByRole('button', { name: 'Aide' });
    helpButton.focus();
    fireEvent.click(helpButton);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Non merci' }), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(helpButton);
    expect(frameChildOf(helpButton).inert).toBe(false);
  });

  it('déplace le focus sur la première question quand l’aide passe aux sujets', () => {
    renderWithSession(<KioskSession />);
    fireEvent.click(screen.getByRole('button', { name: 'Aide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, aidez-moi' }));

    const dialog = screen.getByRole('dialog', { name: 'Que cherchez-vous à faire ?' });
    expect(document.activeElement?.hasAttribute('data-help-topic-choice')).toBe(true);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});

function GuardedAdd() {
  const guard = useDietaryGuard(catalog);
  const [added, setAdded] = useState(false);
  return (
    <KioskLayout step="choose">
      <button
        type="button"
        onClick={() => guard([{ productId: 'pasta-penne', options: [] }], () => setAdded(true))}
      >
        Ajouter des penne
      </button>
      {added ? <output>Ajouté</output> : null}
    </KioskLayout>
  );
}

describe('Confirmation d’un produit signalé, à la borne', () => {
  const filters: DietaryFilters = { avoidedAllergens: ['gluten'], diets: [] };

  function renderGuarded() {
    return renderWithSession(
      <DietaryConfirmationProvider device="kiosk">
        <KioskProviders>
          <GuardedAdd />
        </KioskProviders>
      </DietaryConfirmationProvider>,
      { dietaryFilters: filters },
    );
  }

  it('s’ouvre dans le cadre de la borne, au-dessus d’un contenu inerte', () => {
    renderGuarded();
    const add = screen.getByRole('button', { name: 'Ajouter des penne' });
    add.focus();
    fireEvent.click(add);

    const dialog = screen.getByRole('dialog');
    expect(dialog.closest('.kiosk')).not.toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
    expect(frameChildOf(add).inert).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Retour' }));
  });

  it('ajoute après confirmation et rend le focus au bouton d’ajout', () => {
    renderGuarded();
    const add = screen.getByRole('button', { name: 'Ajouter des penne' });
    add.focus();
    fireEvent.click(add);
    fireEvent.click(screen.getByRole('button', { name: /quand même/ }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Ajouté')).toBeTruthy();
    expect(document.activeElement).toBe(add);
  });

  it('se ferme avec Échap sans ajouter', () => {
    renderGuarded();
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter des penne' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Ajouté')).toBeNull();
  });
});
