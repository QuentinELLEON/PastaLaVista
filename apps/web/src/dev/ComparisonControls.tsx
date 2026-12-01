import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdaptation } from '../adaptation/provider/AdaptationProvider';
import { THRESHOLDS } from '../adaptation/rules/thresholds.config';
import { authApi, orderApi } from '../services/api';
import { QUERY_PARAMS } from '../shared/constants';
import { useSession } from '../state/SessionProvider';
import { COMPARISONS, RELAY_PRODUCT_ID, comparisonSession, type Comparison } from './comparisons';
import { SLOW_DELAYS } from './simulatedSignals';

type Side = 'before' | 'after';

/** Joue un côté d'une comparaison sans toucher à la commande en cours. */
function useComparison() {
  const { state, dispatch } = useSession();
  const { collector, commitNow, resetGuidance, setPartyChoice, setStandardPreview } =
    useAdaptation();
  // La connexion simulée est asynchrone : la commande lue doit être la plus récente
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  return async (comparison: Comparison, side: Side) => {
    const after = side === 'after';
    const account =
      after && comparison.accountId ? await authApi.mockLogin(comparison.accountId) : null;
    resetGuidance();
    setStandardPreview(false);
    const choices = after
      ? {
          ...comparison.session,
          ...(account && { customer: account.customer, sessionToken: account.sessionToken }),
        }
      : {};
    dispatch({ type: 'hydrate', state: comparisonSession(latest.current, choices) });
    if (after && comparison.party) setPartyChoice(comparison.party);
    const guided = after && comparison.difficulties === true;
    if (guided) {
      collector.inject({
        actionDelays: SLOW_DELAYS,
        backAndForth: THRESHOLDS.backAndForth.saturationCount,
      });
    }
    // Démonstration : on applique tout de suite, sans attendre la frontière d'étape
    commitNow(guided ? 'guided' : 'standard');
  };
}

export function ComparisonControls() {
  const play = useComparison();
  const navigate = useNavigate();
  const { state, dispatch } = useSession();
  const { standardPreview, setStandardPreview, resetGuidance } = useAdaptation();
  const [shown, setShown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(label: string, action: () => Promise<void>) {
    setError(null);
    try {
      await action();
      setShown(label);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Comparaison impossible');
    }
  }

  /** 3.7 avant : borne seule, nouvelle session. */
  async function kioskAlone() {
    resetGuidance();
    dispatch({ type: 'reset' });
    navigate('/kiosk');
  }

  /** 3.7 après : une commande préparée « sur smartphone », puis son QR lu à la borne. */
  async function relayFromPhone() {
    const created = await orderApi.createDraft({
      origin: 'smartphone',
      mode: state.mode,
      locale: state.language,
      customerId: null,
      lines: [{ productId: RELAY_PRODUCT_ID, quantity: 1, extraXl: false, options: [] }],
    });
    navigate(`/kiosk/retrieve?${QUERY_PARAMS.token}=${encodeURIComponent(created.token)}`);
  }

  return (
    <>
      <h2>Avant / après</h2>
      <div className="dev-panel__row">
        <button
          type="button"
          aria-pressed={standardPreview}
          onClick={() => setStandardPreview(!standardPreview)}
        >
          {standardPreview ? '✓ ' : ''}Aperçu en IHM standard
        </button>
      </div>
      <p>Retire les règles « utilisateur » sans rien changer à la session.</p>
      <ul className="dev-panel__comparisons">
        {COMPARISONS.map((comparison) => (
          <li key={comparison.id} aria-label={comparison.title}>
            <b>{comparison.title}</b>
            <span>{comparison.where}</span>
            <div className="dev-panel__row">
              {(['before', 'after'] as const).map((side) => {
                const label = `${comparison.id}:${side}`;
                return (
                  <button
                    key={side}
                    type="button"
                    aria-pressed={shown === label}
                    onClick={() => void run(label, () => play(comparison, side))}
                  >
                    {side === 'before' ? 'Avant' : 'Après'}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
        <li aria-label="3.7 Borne seule / smartphone vers borne">
          <b>3.7 Borne seule / smartphone vers borne</b>
          <span>Après : la commande préparée arrive à la borne (scan simulé).</span>
          <div className="dev-panel__row">
            <button type="button" onClick={() => void run('relay:before', kioskAlone)}>
              Avant
            </button>
            <button type="button" onClick={() => void run('relay:after', relayFromPhone)}>
              Après
            </button>
          </div>
        </li>
      </ul>
      {error ? <p role="alert">{error}</p> : null}
    </>
  );
}
