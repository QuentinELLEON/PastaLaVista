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
import type {
  Device,
  DraftProblem,
  GuidanceMode,
  HelpAnswer,
  Locale,
  UiConfig,
} from '@pastalavista/shared';
import { attachInteractionListeners } from '../../sensing/interaction/domListeners';
import { InteractionProvider } from '../../sensing/interaction/InteractionContext';
import { InteractionRecorder } from '../../sensing/interaction/interactionRecorder';
import { createWebcamSensor } from '../../sensing/presence/browserWebcam';
import type { Party, PresenceSensor } from '../../sensing/presence/PresenceSensor';
import { ADAPTATION_TICK_MS } from '../../shared/constants';
import type { DietaryFilters } from '../../shared/dietary';
import type { ProductAffinity } from '../../shared/affinities';
import {
  usePartyPresence,
  type CameraControls,
  type CameraSensorFactory,
} from '../../usermodel/provider/usePartyPresence';
import { useUserModel } from '../../usermodel/provider/useUserModel';
import { INITIAL_HYSTERESIS, computeGuidanceScore, nextGuidanceState } from '../context/guidance';
import { SignalCollector } from '../context/signalCollector';
import type { Context } from '../context/types';
import { StaticRulesEngine, type AdaptationEngine } from '../engine/engine';
import { STANDARD_UI_CONFIG } from '../engine/defaultConfig';
import { THRESHOLDS } from '../rules/thresholds.config';
import { TargetedHelpProvider } from './TargetedHelpProvider';

/** Ce que l'application sait du client et de son appareil : l'unique entrée du fournisseur. */
export interface AdaptationInputs {
  device: Device;
  language: Locale;
  customerId: string | null;
  customerOrderCount: number;
  helpAnswer: HelpAnswer;
  paceAnswer?: HelpAnswer;
  helpRequested: boolean;
  nutritionChoice?: boolean | null;
  dietaryFilters?: DietaryFilters;
  affinity?: ProductAffinity | null;
  proteinMode?: boolean;
  highContrast: boolean;
  handoverReceived: boolean;
  draftProblem: DraftProblem;
}

interface Guidance {
  score: number;
  mode: GuidanceMode;
}

export interface AdaptationValue {
  /** Configuration appliquée à l'IHM. */
  config: UiConfig;
  context: Context;
  firedRuleIds: string[];
  /** Mode de guidage inféré en ce moment (peut précéder le mode appliqué jusqu'à la prochaine frontière d'étape). */
  inferred: Guidance;
  collector: SignalCollector;
  /** À appeler quand l'écran ou l'étape change : c'est là que le profil inféré est appliqué. */
  markStepBoundary: (screenId: string) => void;
  /** Applique immédiatement un mode de guidage (par défaut le mode inféré) : démonstration, réponse explicite du client. */
  commitNow: (mode?: GuidanceMode) => void;
  /** Repart d'un profil neutre (fin de session, changement de persona en démonstration). */
  resetGuidance: () => void;
  setPartyChoice: (party: Exclude<Party, 'unknown'>) => void;
  setPresenceSensor: (sensor: PresenceSensor) => void;
  camera: CameraControls;
}

const AdaptationContext = createContext<AdaptationValue | null>(null);
const defaultEngine = new StaticRulesEngine();
const USER_MODEL_CONFIG = {
  regularMinOrders: THRESHOLDS.regularMinOrders,
  guidanceEnterScore: THRESHOLDS.guidance.enterScore,
  pace: THRESHOLDS.pace,
};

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
  engine = defaultEngine,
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
  const {
    inferred: inferredParty,
    explicit: explicitParty,
    setExplicit: setPartyChoice,
    setSensor: setPresenceSensor,
    applyAtBoundary: applyPresence,
    reset: resetPresence,
    camera,
  } = usePartyPresence(THRESHOLDS.presence, now, createCameraSensor);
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
    const { score } = computeGuidanceScore(signals, inputs.language);
    hysteresis.current = nextGuidanceState(hysteresis.current, score, now(), THRESHOLDS);
    const mode = hysteresis.current.mode;
    setInferred((previous) =>
      previous.score === score && previous.mode === mode ? previous : { score, mode },
    );
  }, [signals, inputs.language, now]);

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
      applyPresence();
    },
    [ownCollector, ownRecorder, applyPresence],
  );
  const commitNow = useCallback(
    (mode?: GuidanceMode) => setAppliedMode(mode ?? inferredRef.current.mode),
    [],
  );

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
      explicitParty,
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
      guidanceMode: appliedMode,
      helpAnswer: inputs.helpAnswer,
      helpRequested: inputs.helpRequested,
      highContrast: inputs.highContrast,
      handoverReceived: inputs.handoverReceived,
      draftProblem: inputs.draftProblem,
    }),
    [user, inputs, signals, inferred.score, appliedMode],
  );

  const decision = useMemo(() => {
    const explanation = engine.explain?.(context);
    return {
      config: explanation?.config ?? engine.decide(context),
      fired: explanation?.firedRuleIds ?? [],
    };
  }, [engine, context]);

  const value = useMemo<AdaptationValue>(
    () => ({
      config: decision.config,
      context,
      firedRuleIds: decision.fired,
      inferred,
      collector: ownCollector,
      markStepBoundary,
      commitNow,
      resetGuidance,
      setPartyChoice,
      setPresenceSensor,
      camera,
    }),
    [
      camera,
      decision,
      context,
      inferred,
      ownCollector,
      markStepBoundary,
      commitNow,
      resetGuidance,
      setPartyChoice,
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
