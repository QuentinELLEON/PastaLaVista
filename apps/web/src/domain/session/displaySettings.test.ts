import { describe, expect, it } from 'vitest';
import type { DisplayRequest, DisplaySettings, SettingOrigin } from '@pastalavista/shared';
import { requestedSettings } from './displaySettings';
import { INITIAL_SESSION, sessionReducer, type SessionAction, type SessionState } from './session';

const run = (state: SessionState, ...actions: SessionAction[]) =>
  actions.reduce(sessionReducer, state);

const apply = (settings: DisplaySettings, origin: SettingOrigin = 'explicit'): SessionAction => ({
  type: 'applyDisplaySettings',
  request: { settings, origin } satisfies DisplayRequest,
});
const cancel = (...settings: (keyof DisplaySettings)[]): SessionAction => ({
  type: 'cancelDisplaySettings',
  settings,
});
const refuse = (...settings: (keyof DisplaySettings)[]): SessionAction => ({
  type: 'refuseDisplaySettings',
  settings,
});
const requested = (state: SessionState) => requestedSettings(state.display);

describe('réglages d’écran demandés', () => {
  it('annuler revient à l’état précédent, demande après demande', () => {
    const compact = run(INITIAL_SESSION, apply({ density: 'standard' }));
    const large = run(compact, apply({ density: 'comfortable' }));
    expect(requested(large)).toEqual({ density: 'comfortable' });
    expect(run(large, cancel('density'))).toEqual(compact);
    expect(run(large, cancel('density'), cancel('density'))).toEqual(INITIAL_SESSION);
  });

  it('un choix explicite l’emporte sur une déduction acceptée', () => {
    const chosen = run(INITIAL_SESSION, apply({ highContrast: false }));
    expect(requested(run(chosen, apply({ highContrast: true }, 'accepted')))).toEqual({
      highContrast: false,
    });
    const guessed = run(INITIAL_SESSION, apply({ highContrast: true }, 'accepted'));
    expect(requested(run(guessed, apply({ highContrast: false })))).toEqual({
      highContrast: false,
    });
  });

  it('un refus retire ce qui a été deviné et vaut pour toute la session', () => {
    const state = run(
      INITIAL_SESSION,
      apply({ showDescriptions: true }, 'accepted'),
      refuse('showDescriptions'),
    );
    expect(requested(state)).toEqual({});
    expect(requested(run(state, apply({ showDescriptions: true }, 'accepted')))).toEqual({});
    // Le client garde la main : le demander lui-même reste possible
    expect(requested(run(state, apply({ showDescriptions: true })))).toEqual({
      showDescriptions: true,
    });
  });

  it('un refus ne retire pas un choix explicite', () => {
    const state = run(INITIAL_SESSION, apply({ density: 'comfortable' }), refuse('density'));
    expect(requested(state)).toEqual({ density: 'comfortable' });
  });

  it('la langue demandée change l’interface, l’annuler retrouve la précédente', () => {
    const english = run(INITIAL_SESSION, { type: 'setLanguage', language: 'en' });
    const russian = run(english, apply({ language: 'ru' }, 'accepted'));
    expect(russian.language).toBe('ru');
    expect(run(russian, cancel('language'))).toEqual(english);
    expect(run(russian, refuse('language')).language).toBe('en');
    // Choisir une langue à l'écran remplace la demande : plus rien à annuler
    const chosen = run(russian, { type: 'setLanguage', language: 'fr' }, cancel('language'));
    expect(chosen.language).toBe('fr');
    expect(requested(chosen)).toEqual({});
  });

  it('le contraste et l’interrupteur kcal passent par le même modèle', () => {
    const state = run(
      INITIAL_SESSION,
      { type: 'setHighContrast', enabled: true },
      { type: 'setNutritionChoice', enabled: true },
    );
    expect(requested(state)).toEqual({ highContrast: true, showNutrition: true });
    expect(requested(run(state, { type: 'dismissNutritionControls' }))).toEqual({
      highContrast: true,
    });
  });

  it('« sans kcal » demandé laisse le mode protéines ; le réactiver rend les grammes', () => {
    const protein = run(INITIAL_SESSION, { type: 'setProteinMode', enabled: true });
    const hidden = run(protein, apply({ showNutrition: false }));
    expect(run(hidden, cancel('showNutrition'))).toEqual(protein);
    expect(requested(run(hidden, { type: 'setProteinMode', enabled: true }))).toEqual({});
  });

  it('la fin de session oublie demandes et refus', () => {
    const state = run(INITIAL_SESSION, apply({ language: 'ru' }), refuse('density'));
    expect(run(state, { type: 'reset' })).toEqual(INITIAL_SESSION);
  });
});
