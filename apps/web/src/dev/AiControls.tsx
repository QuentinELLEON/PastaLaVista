import { useAdaptation } from '../adaptation/provider/AdaptationProvider';
import { explainDifficulty, rulesScorer } from '../adaptation/context/guidanceScorer';
import { StaticRulesEngine } from '../adaptation/engine/engine';
import { GenerativeUiEngine } from '../adaptation/engine/generative/generativeEngine';
import { FEATURE_NAMES } from '../usermodel/detectors/difficultyModel';
import { configDifferences } from './replay/differences';

const rules = new StaticRulesEngine();
const generative = new GenerativeUiEngine(rules);
const MODES = [
  ['rules', 'Règles'],
  ['ai', 'IA'],
] as const;

/** Bascule Règles / IA, explication du modèle et écarts entre les deux IHM : OUTIL DE DÉMONSTRATION. */
export function AiControls() {
  const { engineMode, setEngineMode, context, generation } = useAdaptation();
  const estimate = explainDifficulty(context.signals);
  const differences = configDifferences(rules.decide(context), generative.decide(context));

  return (
    <>
      <h2>Solution active</h2>
      <div className="dev-panel__row" role="group" aria-label="Solution active">
        {MODES.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={engineMode === mode}
            onClick={() => setEngineMode(mode)}
          >
            {label}
          </button>
        ))}
      </div>
      <h2>Difficulté estimée (N1)</h2>
      {estimate ? (
        <>
          <p>
            Modèle {estimate.probability.toFixed(2)}, règles{' '}
            {rulesScorer(context.signals, context.language).toFixed(2)}
            {estimate.guard ? ` (garde-fou : ${estimate.guard})` : ''}
          </p>
          <ul className="dev-panel__comparisons">
            {FEATURE_NAMES.filter((name) => estimate.contributions[name] !== 0).map((name) => (
              <li key={name}>
                {name} : {estimate.contributions[name].toFixed(2)}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Poids inutilisables : la solution à règles répond.</p>
      )}
      <h2>Écarts règles / IA (N2)</h2>
      {generation?.rejected ? <p>Proposition refusée : {generation.rejected}</p> : null}
      <ul className="dev-panel__comparisons">
        {differences.length ? (
          differences.map((difference) => <li key={difference}>{difference}</li>)
        ) : (
          <li>aucun</li>
        )}
      </ul>
    </>
  );
}
