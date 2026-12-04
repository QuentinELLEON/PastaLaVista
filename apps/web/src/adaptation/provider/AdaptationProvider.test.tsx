import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimulatedPresenceSensor } from '../../dev/SimulatedPresenceSensor';
import { THRESHOLDS } from '../rules/thresholds.config';
import { slowDelays } from '../../../test/factories';
import { STANDARD_UI_CONFIG } from '../engine/defaultConfig';
import {
  AdaptationProvider,
  useAdaptation,
  useUiConfig,
  type AdaptationInputs,
  type AdaptationValue,
} from './AdaptationProvider';

const baseInputs: AdaptationInputs = {
  device: 'kiosk',
  language: 'fr',
  customerId: null,
  customerOrderCount: 0,
  helpAnswer: 'none',
  helpRequested: false,
  highContrast: false,
  handoverReceived: false,
  draftProblem: 'none',
};

let api: AdaptationValue;
function Probe() {
  api = useAdaptation();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <output data-testid="state">
        {api.config.profile}|{String(api.config.dialogue.helpPrompt)}|{api.config.language}|
        {api.inferred.mode}|{api.context.guidanceMode}
      </output>
      <input data-testid="typed" ref={input} defaultValue="" />
      <button type="button" data-testid="choice">
        Choisir
      </button>
      <button type="button" data-testid="back" data-signal="back">
        Retour
      </button>
    </div>
  );
}

const state = () => screen.getByTestId('state').textContent;
const difficultySignals = {
  actionDelays: slowDelays(THRESHOLDS.slowness.windowSize),
  backAndForth: THRESHOLDS.backAndForth.saturationCount,
};

describe('AdaptationProvider : continuité de l’expérience', () => {
  let now = 0;
  beforeEach(() => {
    now = 1_000_000;
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });
  afterEach(() => vi.useRealTimers());

  const renderProvider = (inputs: AdaptationInputs) =>
    render(
      <AdaptationProvider inputs={inputs} now={() => now}>
        <Probe />
      </AdaptationProvider>,
    );

  it('sans fournisseur, l’IHM standard sert de repli (le moteur peut être désactivé)', () => {
    function Bare() {
      return <output data-testid="bare">{useUiConfig().profile}</output>;
    }
    render(<Bare />);
    expect(screen.getByTestId('bare').textContent).toBe(STANDARD_UI_CONFIG.profile);
  });

  it('les faits explicites (langue, contraste) s’appliquent immédiatement', () => {
    const { rerender } = renderProvider(baseInputs);
    rerender(
      <AdaptationProvider
        inputs={{ ...baseInputs, language: 'ru', highContrast: true }}
        now={() => now}
      >
        <Probe />
      </AdaptationProvider>,
    );
    expect(state()).toContain('|ru|');
    expect(api.config.presentation.highContrast).toBe(true);
  });

  it('la borne propose l’aide immédiatement et attend une réponse pour changer le parcours', () => {
    renderProvider({ ...baseInputs, language: 'ru' });
    act(() => api.collector.inject({ actionDelays: slowDelays(THRESHOLDS.slowness.windowSize) }));
    expect(api.config.dialogue.helpPrompt).toBe(false);

    act(() => api.collector.inject(difficultySignals));
    expect(api.inferred.mode).toBe('guided');
    expect(api.context.guidanceMode).toBe('standard');
    expect(api.config.dialogue.helpPrompt).toBe(true);
    expect(api.config.profile).toBe('standard');
  });

  it('sur smartphone, le guidage inféré attend toujours la frontière d’étape', () => {
    renderProvider({ ...baseInputs, device: 'smartphone' });
    act(() => api.collector.inject(difficultySignals));
    expect(api.config.dialogue.helpPrompt).toBe(false);
    act(() => api.markStepBoundary('menu'));
    expect(api.config.dialogue.helpPrompt).toBe(true);
  });

  it('applique le bonus de langue aux retours réels captés par L03', () => {
    renderProvider({ ...baseInputs, language: 'en' });
    act(() => api.markStepBoundary('menu'));
    now += 60_000;
    act(() => vi.advanceTimersByTime(1000));
    expect(api.inferred.score).toBe(0.1);
    expect(api.config.dialogue.helpPrompt).toBe(false);

    for (let i = 0; i < THRESHOLDS.slowness.windowSize; i += 1) {
      now += 20_000;
      fireEvent.click(screen.getByTestId('choice'));
    }
    expect(api.inferred.score).toBeCloseTo(0.5);
    expect(api.config.dialogue.helpPrompt).toBe(false);
    fireEvent.click(screen.getByTestId('back'));
    expect(api.inferred.score).toBeCloseTo(0.6);
    expect(api.config.dialogue.helpPrompt).toBe(true);
  });

  it('propose le rythme une fois par session et ne compte pas un retour comme quatrième geste', () => {
    renderProvider(baseInputs);
    act(() => api.markStepBoundary('menu'));
    const click = (target: string) => {
      now += 500;
      fireEvent.click(screen.getByTestId(target));
    };
    for (let i = 0; i < 3; i += 1) click('choice');
    click('back');
    expect(api.context.user.pace.value).toBe('free');
    for (let i = 0; i < 4; i += 1) click('choice');
    const offer = api.context.user.pace;
    expect(offer).toMatchObject({ value: 'offered', source: 'inferred' });
    expect(api.config.dialogue.journey).toBe('free');
    click('back');
    for (let i = 0; i < 4; i += 1) click('choice');
    expect(api.context.user.pace).toEqual(offer);
    act(() => api.resetGuidance());
    expect(api.context.user.pace.value).toBe('free');
  });

  it('accepter l’aide bascule tout de suite en mode guidé ; la refuser revient au standard', () => {
    const { rerender } = renderProvider({ ...baseInputs, language: 'ru' });
    act(() => api.collector.inject(difficultySignals));
    act(() => api.commitNow('guided'));
    rerender(
      <AdaptationProvider
        inputs={{ ...baseInputs, language: 'ru', helpAnswer: 'accepted' }}
        now={() => now}
      >
        <Probe />
      </AdaptationProvider>,
    );
    expect(api.config.profile).toBe('guided');
    rerender(
      <AdaptationProvider
        inputs={{ ...baseInputs, language: 'ru', helpAnswer: 'declined' }}
        now={() => now}
      >
        <Probe />
      </AdaptationProvider>,
    );
    expect(api.config.profile).toBe('standard');
    expect(api.config.dialogue.helpPrompt).toBe(false);
  });

  it('désactiver le mode pressé préserve la saisie et écarte une nouvelle proposition', () => {
    const { rerender } = renderProvider(baseInputs);
    act(() => api.markStepBoundary('menu'));
    for (let i = 0; i < THRESHOLDS.pace.windowSize; i += 1) {
      now += 100;
      fireEvent.click(screen.getByTestId('choice'));
    }
    expect(api.config.dialogue.paceOffer).toBe(true);
    fireEvent.change(screen.getByTestId('typed'), { target: { value: 'Mon choix' } });

    rerender(
      <AdaptationProvider inputs={{ ...baseInputs, paceAnswer: 'accepted' }} now={() => now}>
        <Probe />
      </AdaptationProvider>,
    );
    expect(api.config.dialogue.journey).toBe('express');
    rerender(
      <AdaptationProvider inputs={{ ...baseInputs, paceAnswer: 'declined' }} now={() => now}>
        <Probe />
      </AdaptationProvider>,
    );
    now += 100;
    fireEvent.click(screen.getByTestId('choice'));
    expect(api.config.dialogue).toMatchObject({ paceOffer: false, journey: 'free' });
    expect(screen.getByTestId('typed')).toHaveProperty('value', 'Mon choix');
  });

  it('hystérésis : la sortie du mode guidé exige un score bas tenu 20 s, puis une frontière d’étape', () => {
    const { rerender } = renderProvider({ ...baseInputs, language: 'ru' });
    act(() => api.collector.inject(difficultySignals));
    act(() => api.markStepBoundary('a'));
    expect(api.context.guidanceMode).toBe('guided');

    // Les indices de difficulté disparaissent : le score tombe sous le seuil de sortie.
    act(() => api.collector.reset());
    rerender(
      <AdaptationProvider inputs={{ ...baseInputs, language: 'fr' }} now={() => now}>
        <Probe />
      </AdaptationProvider>,
    );
    expect(api.inferred.mode).toBe('guided');

    now += THRESHOLDS.guidance.exitStabilityMs - 1000;
    act(() => vi.advanceTimersByTime(1000));
    expect(api.inferred.mode).toBe('guided');

    now += 2000;
    act(() => vi.advanceTimersByTime(1000));
    expect(api.inferred.mode).toBe('standard');
    // Le retour au standard n'est appliqué qu'à la frontière d'étape suivante
    expect(api.context.guidanceMode).toBe('guided');
    act(() => api.markStepBoundary('b'));
    expect(api.context.guidanceMode).toBe('standard');
  });

  it('expose le modèle utilisateur de la session et l’oublie à la remise à zéro', () => {
    const regular = { ...baseInputs, customerId: 'cust-jeremy', customerOrderCount: 5 };
    const { rerender } = renderProvider(regular);
    expect(api.context.user.identity.value).toBe('regular');
    const identifiedAt = api.context.user.identity.since;

    now += 5000;
    act(() => api.resetGuidance());
    rerender(
      <AdaptationProvider inputs={baseInputs} now={() => now}>
        <Probe />
      </AdaptationProvider>,
    );
    expect(api.context.user.identity).toMatchObject({ value: 'guest', source: 'default' });
    expect(api.context.user.identity.since).toBeGreaterThan(identifiedAt);
  });

  it('applique la présence à la frontière d’étape après 3 s en entrée et 10 s en sortie', () => {
    renderProvider(baseInputs);
    const sensor = new SimulatedPresenceSensor();
    act(() => api.setPresenceSensor(sensor));
    act(() => sensor.emit('accompanied'));

    now += THRESHOLDS.presence.enterMs - 1;
    act(() => api.markStepBoundary('home'));
    expect(api.context.user.party.value).toBe('unknown');
    now += 1;
    expect(api.context.user.party.value).toBe('unknown');
    act(() => api.markStepBoundary('menu'));
    expect(api.context.user.party).toMatchObject({ value: 'accompanied', source: 'inferred' });

    act(() => sensor.emit('alone'));
    now += THRESHOLDS.presence.exitMs - 1;
    act(() => api.markStepBoundary('compose'));
    expect(api.context.user.party.value).toBe('accompanied');
    now += 1;
    expect(api.context.user.party.value).toBe('accompanied');
    act(() => api.markStepBoundary('pay'));
    expect(api.context.user.party).toMatchObject({ value: 'alone', source: 'inferred' });
  });

  it('ignore un signal fugace et réinitialise le délai à chaque changement', () => {
    renderProvider(baseInputs);
    const sensor = new SimulatedPresenceSensor();
    act(() => api.setPresenceSensor(sensor));
    act(() => sensor.emit('accompanied'));
    now += THRESHOLDS.presence.enterMs - 1;
    act(() => {
      sensor.emit('unknown');
      sensor.emit('accompanied');
    });
    now += 1;
    act(() => api.markStepBoundary('menu'));
    expect(api.context.user.party.value).toBe('unknown');
  });

  it('combine panier et caméra : un groupe vu par l’un l’emporte, tout s’efface en fin de session', () => {
    renderProvider(baseInputs);
    const sensor = new SimulatedPresenceSensor();
    act(() => api.setPresenceSensor(sensor));
    act(() => sensor.emit('alone'));
    now += THRESHOLDS.presence.enterMs;
    act(() => api.markStepBoundary('menu'));
    expect(api.context.user.party).toMatchObject({ value: 'alone', source: 'inferred' });

    act(() => api.observeCartDishes(THRESHOLDS.partyFromCart.enterDishes));
    expect(api.context.user.party).toMatchObject({
      value: 'accompanied',
      source: 'inferred',
      evidence: [`cart:${THRESHOLDS.partyFromCart.enterDishes}-dishes`],
    });

    act(() => api.resetGuidance());
    now += THRESHOLDS.presence.exitMs;
    act(() => api.markStepBoundary('home'));
    expect(api.context.user.party).toMatchObject({ value: 'unknown', source: 'default' });
  });

  it('sans caméra, le panier suffit : deux plats proposent l’offre duo, un plat la retire', () => {
    renderProvider(baseInputs);
    act(() => api.markStepBoundary('home'));
    expect(api.context.user.party).toMatchObject({ value: 'unknown', source: 'default' });
    expect(api.config.content.groupOffer).toBeNull();

    act(() => api.observeCartDishes(2));
    expect(api.context.user.party.value).toBe('accompanied');
    expect(api.config.content.groupOffer).toBe('duo');

    act(() => api.observeCartDishes(1));
    expect(api.context.user.party.value).toBe('unknown');
    expect(api.config.content.groupOffer).toBeNull();
  });

  it('le panier sert aussi sur le smartphone, la caméra seulement sur la borne', () => {
    renderProvider({ ...baseInputs, device: 'smartphone' });
    const sensor = new SimulatedPresenceSensor();
    act(() => api.setPresenceSensor(sensor));
    act(() => sensor.emit('accompanied'));
    now += THRESHOLDS.presence.enterMs;
    act(() => api.markStepBoundary('menu'));
    expect(api.context.user.party.value).toBe('unknown');
    act(() => api.observeCartDishes(2));
    expect(api.context.user.party.value).toBe('accompanied');
  });

  it('préserve l’état saisi quand la configuration change (aucun remontage)', () => {
    const { rerender } = renderProvider(baseInputs);
    const input = screen.getByTestId('typed') as HTMLInputElement;
    input.value = '12 ';
    rerender(
      <AdaptationProvider
        inputs={{ ...baseInputs, language: 'ru', helpAnswer: 'accepted' }}
        now={() => now}
      >
        <Probe />
      </AdaptationProvider>,
    );
    expect(screen.getByTestId('typed')).toBe(input);
    expect((screen.getByTestId('typed') as HTMLInputElement).value).toBe('12 ');
  });
});
