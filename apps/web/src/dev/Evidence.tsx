import { useLocation } from 'react-router-dom';
import { detectDevice, readDeviceSignals } from '../adaptation/context/deviceDetection';
import { toFacts, type Context } from '../adaptation/context/types';
import { useAdaptation } from '../adaptation/provider/AdaptationProvider';
import { RULES } from '../adaptation/rules/rules.data';
import { SUGGESTION_POLICY } from '../adaptation/rules/suggestions.data';
import { useDisplayedSuggestions } from '../ui/hooks/suggestionLog';
import { THRESHOLDS } from '../adaptation/rules/thresholds.config';
import { computeGuidanceScore } from '../adaptation/context/guidance';
import { medianActionRatio, type ActionDelay } from '../usermodel/detectors/actionTiming';
import { defaultFacet, facet as makeFacet } from '../usermodel/facets/facet';
import type { Facet, FacetName } from '../usermodel/facets/types';
import { useDeviceOverride } from './DeviceOverride';

/** Les dimensions de docs/conception/02, section 1, dans l'ordre du modèle utilisateur. */
const FACET_LABELS: Record<FacetName, string> = {
  identity: 'Identité',
  pace: 'Rythme',
  guidance: 'Accompagnement',
  language: 'Langue',
  nutrition: 'Nutrition',
  dietary: 'Contraintes alimentaires',
  affinities: 'Affinités',
  party: 'Groupe',
};

const SOURCE_LABELS = {
  default: 'valeur de départ',
  inferred: 'déduit',
  account: 'compte',
  explicit: 'choisi par le client',
} as const;

const showValue = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

function Dimension({ label, facet }: { label: string; facet: Facet<unknown> }) {
  return (
    <li>
      <b>{label}</b> : {showValue(facet.value)}
      <small>
        {SOURCE_LABELS[facet.source]} · confiance {Math.round(facet.confidence * 100)} %
        <br />
        signaux : {facet.evidence.join(', ') || 'aucun'}
      </small>
    </li>
  );
}

/** Les trois dimensions de 02 tenues hors du modèle utilisateur, présentées au même format. */
function useContextDimensions(context: Context): [string, Facet<unknown>][] {
  const { pathname, search } = useLocation();
  const { override } = useDeviceOverride();
  const { reason } = detectDevice(readDeviceSignals(pathname, search, override));
  const order = context.handoverReceived ? 'reprise du téléphone' : 'nouvelle';
  return [
    ['Dispositif', makeFacet(context.device, 'inferred', [`détection : ${reason}`])],
    [
      'Commande',
      context.handoverReceived || context.draftProblem !== 'none'
        ? makeFacet(order, 'explicit', [`problème : ${context.draftProblem}`])
        : defaultFacet(order),
    ],
    [
      'Accessibilité',
      context.highContrast
        ? makeFacet('contraste élevé', 'explicit', ['bouton accessibilité'])
        : defaultFacet('standard'),
    ],
  ];
}

/** Commandes absentes de l'IHM standard, proposées d'après le profil (L32). */
const PROFILE_CONTROLS = [
  ['nutritionControls', 'Kcal, protéines et mode protéines'],
  ['dietaryControls', 'Filtres alimentaires mis en évidence'],
] as const;

const yesNo = (value: unknown) => (value === true ? 'oui' : 'non');

/** Pourquoi chaque commande est visible ou non : la règle la plus forte qui l'écrit, sinon le standard. */
function ProfileControls({ context, firedRuleIds }: { context: Context; firedRuleIds: string[] }) {
  const { config } = useAdaptation();
  const facts = toFacts(context);
  return (
    <details>
      <summary>Commandes nutrition et filtres</summary>
      <ul>
        {PROFILE_CONTROLS.map(([key, label]) => {
          const decider = RULES.filter(
            (rule) => firedRuleIds.includes(rule.id) && rule.patch.content?.[key] !== undefined,
          ).sort((a, b) => b.priority - a.priority)[0];
          return (
            <li key={key}>
              <b>{label}</b> : {config.content[key] ? 'visibles' : 'absentes'}
              <small>
                {decider
                  ? `${decider.id} : ${decider.summary}`
                  : 'aucune règle : IHM standard (aide « ? » et accès « Allergènes »)'}
              </small>
            </li>
          );
        })}
      </ul>
      <p>
        Affinité protéines {yesNo(facts.proteinAffinity)} · kcal choisies{' '}
        {yesNo(facts.nutritionExplicit)} · masquées {yesNo(facts.nutritionControlsDismissed)} ·
        filtres utilisés {yesNo(facts.dietaryFiltersUsed)} · sans gluten choisi{' '}
        {yesNo(facts.glutenFreeChosen)}
      </p>
    </details>
  );
}

const PLACEMENT_LABELS = {
  'for-you': 'Onglet « Pour vous »',
  'after-add': 'Après l’ajout d’un plat',
  checkout: 'Avant de payer',
} as const;

/** Suggestions à l'écran (L34) : où, quoi, et la règle de suggestion qui les a produites. */
function DisplayedSuggestions() {
  const displayed = useDisplayedSuggestions();
  return (
    <details>
      <summary>Suggestions affichées ({displayed.length})</summary>
      <ul>
        {displayed.map((suggestion) => {
          const rule = SUGGESTION_POLICY.rules.find(({ id }) => id === suggestion.ruleId);
          const strategy = SUGGESTION_POLICY.strategies.find(
            ({ id }) => id === suggestion.strategy,
          );
          const facet = FACET_LABELS[strategy?.facet as FacetName] ?? 'aucune (IHM standard)';
          return (
            <li key={suggestion.id}>
              <b>{PLACEMENT_LABELS[suggestion.placement]}</b> :{' '}
              {suggestion.offerId
                ? `offre ${suggestion.offerId}`
                : suggestion.products.map(({ name }) => name).join(', ')}
              <small>
                stratégie {suggestion.strategy} (facette {facet}) · raison {suggestion.reason} ·{' '}
                {suggestion.ruleId}
                {rule ? ` : ${rule.summary}` : ''}
              </small>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

function Ratios({ title, samples, windowSize, limit }: RatiosProps) {
  const median = medianActionRatio(samples, windowSize);
  return (
    <>
      <p>
        {title} : médiane{' '}
        {median === null ? `en attente (${samples.length}/${windowSize})` : median.toFixed(2)} ·{' '}
        {limit}
      </p>
      <ol>
        {samples.map((sample, index) => (
          <li key={index}>
            {seconds(sample.delayMs)} / réf. {seconds(sample.referenceMs)} ={' '}
            {(sample.delayMs / sample.referenceMs).toFixed(2)}
          </li>
        ))}
      </ol>
    </>
  );
}

interface RatiosProps {
  title: string;
  samples: readonly ActionDelay[];
  windowSize: number;
  limit: string;
}

/** Pourquoi chaque adaptation s'applique : dimensions, contexte, règles et références KLM. */
export function Evidence() {
  const { context, inferred, firedRuleIds, standardPreview } = useAdaptation();
  const { signals, user } = context;
  const { parts } = computeGuidanceScore(signals, context.language);
  const fired = RULES.filter((rule) => firedRuleIds.includes(rule.id));
  const contextDimensions = useContextDimensions(context);

  return (
    <>
      <details>
        <summary>Dimensions du client</summary>
        <ul>
          {(Object.keys(FACET_LABELS) as FacetName[]).map((name) => (
            <Dimension key={name} label={FACET_LABELS[name]} facet={user[name]} />
          ))}
          {contextDimensions.map(([label, dimension]) => (
            <Dimension key={label} label={label} facet={dimension} />
          ))}
        </ul>
      </details>
      <details>
        <summary>Signaux et références KLM</summary>
        <p>
          Score {inferred.score.toFixed(2)} (entrée {THRESHOLDS.guidance.enterScore}) · lenteur{' '}
          {parts.slowness} · retours {signals.backAndForth} · taps ratés {signals.missedTaps} ·
          bonus de langue {parts.languageBonus}
        </p>
        <Ratios
          title="Lenteur"
          samples={signals.actionDelays}
          windowSize={THRESHOLDS.slowness.windowSize}
          limit={`lent au-dessus de ${THRESHOLDS.slowness.factor}`}
        />
        <Ratios
          title="Rythme (appuis sans erreur)"
          samples={signals.cleanActionDelays}
          windowSize={THRESHOLDS.pace.windowSize}
          limit={`rapide sous ${THRESHOLDS.pace.maximumRatio}`}
        />
        <p>Rapport = délai observé / référence KLM et lecture de l’écran (hypothèses).</p>
      </details>
      <ProfileControls context={context} firedRuleIds={firedRuleIds} />
      <DisplayedSuggestions />
      <details>
        <summary>Règles déclenchées ({fired.length})</summary>
        {standardPreview ? <p>Aperçu standard : règles « utilisateur » retirées.</p> : null}
        <ul>
          {fired.map((rule) => (
            <li key={rule.id}>
              <b>{rule.id}</b> : {rule.summary}
              <small>
                axe {rule.axis} · {rule.levels.join(', ')}
              </small>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
