import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { THRESHOLDS } from '../rules/thresholds.config';
import {
  AdaptationProvider,
  useAdaptation,
  type AdaptationInputs,
  type AdaptationValue,
} from './AdaptationProvider';

const regular: AdaptationInputs = {
  device: 'kiosk',
  language: 'fr',
  customerId: 'cust-jeremy',
  customerOrderCount: 5,
  helpAnswer: 'none',
  helpRequested: false,
  highContrast: true,
  handoverReceived: false,
  draftProblem: 'none',
};

let api: AdaptationValue;

function Probe() {
  api = useAdaptation();
  return <input data-testid="typed" />;
}

function renderProvider(inputs: AdaptationInputs) {
  return render(
    <AdaptationProvider inputs={inputs}>
      <Probe />
    </AdaptationProvider>,
  );
}

afterEach(cleanup);

describe('bascule « avant / après »', () => {
  it('retire les règles « utilisateur » sans perdre ni la saisie ni le contexte', () => {
    renderProvider(regular);
    const adapted = api.config;
    const context = api.context;
    fireEvent.change(screen.getByTestId('typed'), { target: { value: 'Mon choix' } });
    expect(adapted.content.showUsualFirst).toBe(true);

    act(() => api.setStandardPreview(true));
    expect(api.config.content.showUsualFirst).toBe(false);
    expect(api.config.dialogue.defaultPayment).toBe('choice');
    expect(api.firedRuleIds).not.toContain('RU1');
    expect(api.context).toBe(context);
    expect(screen.getByTestId('typed')).toHaveProperty('value', 'Mon choix');

    act(() => api.setStandardPreview(false));
    expect(api.config).toEqual(adapted);
  });

  it('garde le dispositif et l’accessibilité : seul l’axe utilisateur disparaît', () => {
    const kiosk = renderProvider(regular);
    act(() => api.setStandardPreview(true));
    expect(api.config.dialogue.codeEntryFallback).toBe(true);
    expect(api.config.presentation.highContrast).toBe(true);
    kiosk.unmount();

    renderProvider({ ...regular, device: 'smartphone' });
    act(() => api.setStandardPreview(true));
    expect(api.config.layout).toBe('smartphone');
    expect(api.config.dialogue.paymentOnDevice).toBe(false);
  });

  it('s’arrête à la fin de la session', () => {
    renderProvider(regular);
    act(() => api.setStandardPreview(true));
    act(() => api.resetGuidance());
    expect(api.standardPreview).toBe(false);
    expect(api.config.dialogue.inactivityTimeoutMs).toBe(THRESHOLDS.inactivity.standardMs);
  });
});
