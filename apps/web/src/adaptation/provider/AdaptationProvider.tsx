import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { GuidanceMode, UiConfig } from '@pastalavista/shared';
import { attachInteractionListeners } from '../../sensing/interaction/domListeners';
import { InteractionProvider } from '../../sensing/interaction/InteractionContext';
import { InteractionRecorder } from '../../sensing/interaction/interactionRecorder';
import { createWebcamSensor } from '../../sensing/presence/browserWebcam';
import { ADAPTATION_TICK_MS } from '../../shared/constants';
import {
  usePartyPresence,
  type CameraSensorFactory,
} from '../../usermodel/provider/usePartyPresence';
import { useUserModel } from '../../usermodel/provider/useUserModel';
import { INITIAL_HYSTERESIS, nextGuidanceState } from '../context/guidance';
import { SignalCollector } from '../context/signalCollector';
import type { Context } from '../context/types';
import { StaticRulesEngine, type AdaptationEngine } from '../engine/engine';
import { STANDARD_UI_CONFIG } from '../engine/defaultConfig';
import { RULES } from '../rules/rules.data';
import { THRESHOLDS, USER_MODEL_CONFIG } from '../rules/thresholds.config';
import { TargetedHelpProvider } from './TargetedHelpProvider';
import type { AdaptationInputs, AdaptationValue, Guidance } from './types';
import { useEngineMode } from './useEngineMode';

export type { AdaptationInputs, AdaptationValue } from './types';

const AdaptationContext = createContext<AdaptationValue | null>(null);
/** « Avant » : l'IHM standard de l'appareil. Dispositif, langue et accessibilité restent actifs. */
const standardEngine = new StaticRulesEngine(RULES.filter((rule) => rule.axis !== 'user'));

interface Props {
  inputs: AdaptationInputs;
  children: ReactNode;
  engine?: AdaptationEngine;
  collector?: SignalCollector;
  recorder?: InteractionRecorder;
  now?: () => number;
  createCameraSensor?: CameraSensorFactory;
}

/**
 * Fournit la configuration d'IHM décidée par le moteur.
 * - Les faits EXPLICITES (langue, compte, contraste, réponse à l'aide, appareil) s'appliquent tout de suite.
 * - Le profil déduit du COMPORTEMENT (mode guidé) ne s'applique qu'aux frontières d'étape,
 *   après hystérésis, jamais au milieu d'un choix.
 */
export function AdaptationProvider({
  inputs,
  children,
  engine,
  collector,
  recorder,
  now = Date.now,
  createCameraSensor = createWebcamSensor,
}: Props) {
  const ownRecorder = useMemo(() => recorder ?? new InteractionRecorder(now), [recorder, now]);
  useEffect(() => attachInteractionListeners(ownRecorder), [ownRecorder]);
  const ownCollector = useMemo(() => collector ?? new SignalCollector(now), [collector, now]);
  const [signals, setSignals] = useState(() => ownCollector.snapshot());
  const [inferred, setInferred] = useState<Guidance>({ score: 0, mode: 'standard' });
  const [appliedMode, setAppliedMode] = useState<GuidanceMode>('standard');
  const [appliedScore, setAppliedScore] = useState(0);
  const { mode: engineMode, setMode: setEngineMode, ...solution } = useEngineMode(engine);
  const { engine: activeEngine, scorer } = solution;
  const previousConfig = useRef<UiConfig | undefined>(undefined);
  const {
    inferred: inferredParty,
    fromCart: cartParty,
    observeCartDishes,
    simulated: simulatedParty,
    setSimulated: simulateParty,
    setSensor: setPresenceSensor,
    applyAtBoundary: applyPresence,
    reset: resetPresence,
    camera,
  } = usePartyPresence(THRESHOLDS.presence, THRESHOLDS.partyFromCart, now, createCameraSensor);
  const [standardPreview, setStandardPreview] = useState(false);
  // Retenu pour la session : retirer le produit ne cache pas de nouveau les filtres
  const [glutenFreeChosen, setGlutenFreeChosen] = useState(false);
  const observeGlutenFreeChoice = useCallback((chosen: boolean) => {
    if (chosen) setGlutenFreeChosen(true);
  }, []);
  const hysteresis = useRef(INITIAL_HYSTERESIS);
  const inferredRef = useRef(inferred);
  inferredRef.current = inferred;

  useEffect(
    () => ownCollector.subscribe(() => setSignals(ownCollector.snapshot())),
    [ownCollector],
  );

  useEffect(() => {
    return ownRecorder.subscribe((events) => ownCollector.observe(events));
  }, [ownCollector, ownRecorder]);

  // Recalcule le score et l'hystérésis à chaque signal et à chaque seconde (la sortie dépend du temps)
  const evaluate = useCallback(() => {
    const score = scorer(signals, inputs.language);
    hysteresis.current = nextGuidanceState(hysteresis.current, score, now(), THRESHOLDS);
    const mode = hysteresis.current.mode;
    setInferred((previous) =>
      previous.score === score && previous.mode === mode ? previous : { score, mode },
    );
  }, [signals, inputs.language, now, scorer]);

  useEffect(evaluate, [evaluate]);
  useEffect(() => {
    const id = window.setInterval(evaluate, ADAPTATION_TICK_MS);
    return () => window.clearInterval(id);
  }, [evaluate]);

  const markStepBoundary = useCallback(
    (screenId: string) => {
      ownRecorder.enterScreen(screenId);
      ownCollector.enterScreen(screenId);
      setAppliedMode(inferredRef.current.mode);
      setAppliedScore(inferredRef.current.score);
      applyPresence();
    },
    [ownCollector, ownRecorder, applyPresence],
  );
  const commitNow = useCallback((mode?: GuidanceMode) => {
    setAppliedMode(mode ?? inferredRef.current.mode);
    setAppliedScore(inferredRef.current.score);
  }, []);

  const { user, reset: resetUserModel } = useUserModel(
    {
      device: inputs.device,
      language: inputs.language,
      customerId: inputs.customerId,
      customerOrderCount: inputs.customerOrderCount,
      helpAnswer: inputs.helpAnswer,
      paceAnswer: inputs.paceAnswer,
      nutritionChoice: inputs.nutritionChoice ?? null,
      guidanceScore: inferred.score,
      guidanceMode: appliedMode,
      cleanActionDelays: signals.cleanActionDelays,
      dietaryFilters: inputs.dietaryFilters,
      affinity: inputs.affinity,
      proteinMode: inputs.proteinMode,
      inferredParty,
      cartParty,
      simulatedParty,
    },
    USER_MODEL_CONFIG,
    now,
  );

  const resetGuidance = useCallback(() => {
    ownRecorder.reset();
    ownCollector.reset();
    resetUserModel();
    resetPresence();
    hysteresis.current = INITIAL_HYSTERESIS;
    setInferred({ score: 0, mode: 'standard' });
    setAppliedMode('standard');
    setAppliedScore(0);
    previousConfig.current = undefined;
    setStandardPreview(false);
    setGlutenFreeChosen(false);
  }, [ownCollector, ownRecorder, resetUserModel, resetPresence]);

  const context = useMemo<Context>(
    () => ({
      user,
      device: inputs.device,
      language: inputs.language,
      customerId: inputs.customerId,
      customerOrderCount: inputs.customerOrderCount,
      signals,
      guidanceScore: inferred.score,
      appliedScore,
      guidanceMode: appliedMode,
      helpAnswer: inputs.helpAnswer,
      helpRequested: inputs.helpRequested,
      highContrast: inputs.highContrast,
      requested: inputs.requested ?? {},
      handoverReceived: inputs.handoverReceived,
      draftProblem: inputs.draftProblem,
      nutritionControlsDismissed: inputs.nutritionControlsDismissed ?? false,
      dietaryFiltersUsed: inputs.dietaryFiltersUsed ?? false,
      glutenFreeChosen,
    }),
    [user, inputs, signals, inferred.score, appliedScore, appliedMode, glutenFreeChosen],
  );

  const decision = useMemo(() => {
    // Seul l'affichage change : contexte, signaux et session restent identiques
    const active = standardPreview ? standardEngine : activeEngine;
    const explanation = active.explain?.(context, previousConfig.current);
    return {
      config: explanation?.config ?? active.decide(context, previousConfig.current),
      fired: explanation?.firedRuleIds ?? [],
      generation: explanation?.generation,
    };
  }, [activeEngine, context, standardPreview]);
  useEffect(() => {
    previousConfig.current = decision.config;
  }, [decision]);

  const value = useMemo<AdaptationValue>(
    () => ({
      config: decision.config,
      context,
      firedRuleIds: decision.fired,
      generation: decision.generation,
      engineMode,
      setEngineMode,
      inferred,
      collector: ownCollector,
      markStepBoundary,
      commitNow,
      resetGuidance,
      observeCartDishes,
      observeGlutenFreeChoice,
      simulateParty,
      setPresenceSensor,
      camera,
      standardPreview,
      setStandardPreview,
    }),
    [
      standardPreview,
      camera,
      engineMode,
      setEngineMode,
      decision,
      context,
      inferred,
      ownCollector,
      markStepBoundary,
      commitNow,
      resetGuidance,
      observeCartDishes,
      observeGlutenFreeChoice,
      simulateParty,
      setPresenceSensor,
    ],
  );

  return (
    <AdaptationContext.Provider value={value}>
      <InteractionProvider recorder={ownRecorder}>
        <TargetedHelpProvider
          recorder={ownRecorder}
          // Une seule aide à la fois ; un refus vaut aussi pour les conseils
          blocked={
            inputs.helpRequested ||
            inputs.helpAnswer === 'declined' ||
            decision.config.dialogue.helpPrompt
          }
        >
          {children}
        </TargetedHelpProvider>
      </InteractionProvider>
    </AdaptationContext.Provider>
  );
}

export function useAdaptation(): AdaptationValue {
  const value = useContext(AdaptationContext);
  if (!value) throw new Error('useAdaptation doit être utilisé dans un AdaptationProvider');
  return value;
}

/** Configuration d'IHM courante ; l'IHM standard sert de repli si aucun fournisseur n'est monté (moteur désactivé). */
export function useUiConfig(): UiConfig {
  const value = useContext(AdaptationContext);
  return value?.config ?? STANDARD_UI_CONFIG;
}

export function useNutritionFacet() {
  return useContext(AdaptationContext)?.context.user.nutrition;
}

/** Signale une frontière d'étape à chaque changement d'écran (ou d'étape de composition). */
export function useStepBoundary(screenId: string): void {
  const value = useContext(AdaptationContext);
  const mark = value?.markStepBoundary;
  useEffect(() => {
    mark?.(screenId);
  }, [mark, screenId]);
}
