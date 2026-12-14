import { useState } from 'react';
import {
  DISPLAY_SETTING_NAMES,
  LOCALES,
  SETTING_ORIGINS,
  displayRequestSchema,
  type DisplaySettingName,
  type SettingOrigin,
} from '@pastalavista/shared';
import { useSession } from '../state/SessionProvider';

const ON_OFF = [true, false] as const;

/** Valeurs proposées à la simulation, une ligne par réglage. */
const CHOICES: Record<DisplaySettingName, readonly (string | boolean)[]> = {
  highContrast: ON_OFF,
  density: ['comfortable', 'standard'],
  journey: ['guided'],
  showDescriptions: ON_OFF,
  showNutrition: ON_OFF,
  textScale: ['large', 'standard'],
  theme: ['dark', 'light'],
  language: LOCALES,
};

const ORIGIN_LABELS: Record<SettingOrigin, string> = {
  explicit: 'Explicite',
  accepted: 'Devinée puis acceptée',
};

const label = (value: string | boolean) =>
  typeof value === 'string' ? value : value ? 'oui' : 'non';

/** Simule une demande de réglage d'écran, en attendant l'assistant : OUTIL DE DÉMONSTRATION. */
export function DisplayRequestControls() {
  const { state, dispatch } = useSession();
  const [origin, setOrigin] = useState<SettingOrigin>('explicit');
  const { requested, refused } = state.display;

  function request(name: DisplaySettingName, value: string | boolean) {
    // Même validation que pour une demande venue de l'extérieur
    const parsed = displayRequestSchema.parse({ settings: { [name]: value }, origin });
    dispatch({ type: 'applyDisplaySettings', request: parsed });
  }

  return (
    <>
      <h2>Demande de réglage</h2>
      <div className="dev-panel__row" role="group" aria-label="Origine de la demande">
        {SETTING_ORIGINS.map((candidate) => (
          <button
            key={candidate}
            type="button"
            aria-pressed={origin === candidate}
            onClick={() => setOrigin(candidate)}
          >
            {ORIGIN_LABELS[candidate]}
          </button>
        ))}
      </div>
      <ul className="dev-panel__comparisons">
        {DISPLAY_SETTING_NAMES.map((name) => {
          const current = requested[name];
          return (
            <li key={name} aria-label={name}>
              <b>{name}</b>
              <span>
                {current
                  ? `${label(current.value)} (${ORIGIN_LABELS[current.origin]})`
                  : 'non demandé'}
                {refused.includes(name) ? ', refusé pour la session' : ''}
              </span>
              <div className="dev-panel__row">
                {CHOICES[name].map((value) => (
                  <button key={String(value)} type="button" onClick={() => request(name, value)}>
                    {label(value)}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={!current}
                  onClick={() => dispatch({ type: 'cancelDisplaySettings', settings: [name] })}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'refuseDisplaySettings', settings: [name] })}
                >
                  Refuser
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
