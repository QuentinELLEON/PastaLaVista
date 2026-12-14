import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HelpAnswer } from '@pastalavista/shared';
import { SignalCollector } from '../../adaptation/context/signalCollector';
import {
  AdaptationProvider,
  useAdaptation,
  type AdaptationValue,
} from '../../adaptation/provider/AdaptationProvider';
import type { SessionState } from '../../domain/session/session';
import { InteractionRecorder } from '../../sensing/interaction/interactionRecorder';
import { catalogApi } from '../../services/api';
import { CatalogProvider } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { requestedSettings } from '../../domain/session/displaySettings';
import { CATEGORIES, PRODUCTS } from '../../../test/catalogFixture';
import { renderWithSession } from '../../../test/render';
import { NutritionToggle } from './NutritionToggle';
import { TargetedHelp } from './TargetedHelp';

let now = 0;
let recorder: InteractionRecorder;
let collector: SignalCollector;
let adaptation: AdaptationValue;

function Screen() {
  adaptation = useAdaptation();
  return (
    <>
      <button type="button" disabled data-sense-condition="choose-pasta">
        Étape suivante
      </button>
      <button type="button">Payer</button>
      <NutritionToggle />
      <TargetedHelp />
    </>
  );
}

function Harness({ helpAnswer }: { helpAnswer: HelpAnswer }) {
  const { state } = useSession();
  return (
    <AdaptationProvider
      recorder={recorder}
      collector={collector}
      now={() => now}
      inputs={{
        device: 'kiosk',
        language: state.language,
        customerId: null,
        customerOrderCount: 0,
        helpAnswer,
        helpRequested: state.helpRequested,
        nutritionChoice: requestedSettings(state.display).showNutrition ?? null,
        highContrast: false,
        handoverReceived: false,
        draftProblem: 'none',
      }}
    >
      <CatalogProvider>
        <Screen />
      </CatalogProvider>
      <output data-testid="requested">{String(state.helpRequested)}</output>
    </AdaptationProvider>
  );
}

const start = (initial: Partial<SessionState> = {}, helpAnswer: HelpAnswer = 'none') =>
  renderWithSession(<Harness helpAnswer={helpAnswer} />, initial);

/** Deux appuis espacés sur le bouton inactif. */
function insistOnDisabledButton() {
  const button = screen.getByRole('button', { name: 'Étape suivante' });
  for (let tap = 0; tap < 2; tap += 1) {
    now += 2000;
    act(() => void fireEvent.pointerDown(button));
  }
}
const rejectCodeTwice = () =>
  act(() => {
    recorder.codeRejected('format');
    recorder.codeRejected('server');
  });
const advice = () => document.querySelector('[data-targeted-help]');

describe('aide ciblée à l’écran', () => {
  beforeEach(() => {
    now = 1000;
    recorder = new InteractionRecorder(() => now);
    collector = new SignalCollector(() => now);
    vi.spyOn(catalogApi, 'products').mockResolvedValue(PRODUCTS);
    vi.spyOn(catalogApi, 'categories').mockResolvedValue(CATEGORIES);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('explique la condition dans une zone annoncée, sans prendre le focus', () => {
    start();
    const region = document.querySelector('[aria-live="polite"]');
    expect(region).not.toBeNull();
    screen.getByRole('button', { name: 'Payer' }).focus();

    insistOnDisabledButton();

    expect(region?.textContent).toContain('Pour continuer, touchez d’abord un type de pâtes.');
    expect(document.activeElement?.textContent).toBe('Payer');
  });

  it('refermée, elle ne revient pas ; une nouvelle session repart de zéro', () => {
    start();
    insistOnDisabledButton();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(advice()).toBeNull();

    insistOnDisabledButton();
    expect(advice()).toBeNull();

    act(() => adaptation.resetGuidance());
    insistOnDisabledButton();
    expect(advice()).not.toBeNull();
  });

  it('une seule aide à la fois, retirée quand on quitte l’écran', () => {
    start();
    act(() => adaptation.markStepBoundary('compose:pasta'));
    insistOnDisabledButton();
    rejectCodeTwice();
    expect(document.querySelectorAll('[data-targeted-help]')).toHaveLength(1);
    expect(advice()?.getAttribute('data-targeted-help')).toBe('A15-blocked-choose-pasta');

    act(() => adaptation.markStepBoundary('compose:sauce'));
    expect(advice()).toBeNull();
  });

  it('montre le format du code, puis ouvre l’aide « ? » à la demande', () => {
    start();
    rejectCodeTwice();
    screen.getByText('Exemple de code : PL-1234, soit PL- suivi de 4 chiffres.');

    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir l’aide' }));

    expect(screen.getByTestId('requested').textContent).toBe('true');
    expect(advice()).toBeNull();
  });

  it('propose un récapitulatif après deux ajouts retirés', async () => {
    start({
      cart: [{ id: 'l1', productId: 'pasta-penne', quantity: 2, extraXl: false, options: [] }],
    });
    // Le catalogue se charge avant que le client n'agisse
    await act(async () => undefined);
    act(() => {
      for (const id of ['a', 'b']) {
        recorder.itemAdded(id);
        recorder.itemRemoved(id);
      }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Voir ma commande' }));
    screen.getByText('2 × Penne');
    expect(advice()?.textContent).toContain('17,00');
    expect(screen.queryByText('840 kcal · 28 g de protéines')).toBeNull();
    fireEvent.click(screen.getByRole('switch', { name: 'Afficher kcal et protéines' }));
    expect(screen.getByText('840 kcal · 28 g de protéines')).toBeTruthy();
  });

  it('respecte une aide refusée', () => {
    start({}, 'declined');
    insistOnDisabledButton();
    rejectCodeTwice();
    expect(advice()).toBeNull();
  });

  it('ne change ni le score de guidage ni les signaux, même quand on la touche', () => {
    start();
    rejectCodeTwice();
    const signals = collector.snapshot();
    const events = recorder.events();
    const close = screen.getByRole('button', { name: 'Fermer' });

    act(() => {
      fireEvent.pointerDown(close);
      fireEvent.click(close);
    });

    expect(collector.snapshot()).toEqual(signals);
    expect(recorder.events()).toBe(events);
    expect(adaptation.inferred).toEqual({ score: 0, mode: 'standard' });
    expect(adaptation.config.profile).toBe('standard');
  });
});
