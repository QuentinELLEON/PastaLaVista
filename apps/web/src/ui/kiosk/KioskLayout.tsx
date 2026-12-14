import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_LOCALE, type Locale } from '@pastalavista/shared';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { useAdaptation } from '../../adaptation/provider/AdaptationProvider';
import { KIOSK_HEIGHT_PX, KIOSK_WIDTH_PX, STAFF_CALLED_NOTICE_MS } from '../../shared/constants';
import { useSession } from '../../state/SessionProvider';
import { useEndSession } from '../hooks/useEndSession';
import { useInactivity } from '../hooks/useInactivity';
import { useScrollTopOnChange } from '../hooks/useScrollTopOnChange';
import { Button } from '../shared/Button';
import { DietaryControls } from '../shared/DietaryControls';
import { useDietaryConfirmationOpen } from '../shared/DietaryConfirmation';
import { NutritionControls, NutritionDefault } from '../shared/NutritionToggle';
import { TargetedHelp } from '../shared/TargetedHelp';
import { CameraIndicator } from './CameraPresence';
import { HelpGuide } from './help/HelpGuide';
import { useHelpTutorial } from './help/HelpTutorialProvider';
import { KioskHelpHost } from './help/KioskHelpDialog';
import { KioskDialog, KioskDialogLayer } from './KioskDialog';
import { KioskDietaryConfirmation } from './KioskDietaryConfirmation';
import { TOPIC_TARGETS } from './help/helpTopics';
import { StepIndicator, TerminalStrip, TopBar, type KioskStep } from './KioskParts';
import { KIOSK_PATHS } from './kioskPaths';
import './kiosk.css';
import './kiosk-screens.css';
import './help/help.css';

/** Met la borne 810 x 1440 à l'échelle de la fenêtre (rendu réaliste sur n'importe quel écran). */
function useFitScale(): number {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const update = () =>
      setScale(Math.min(window.innerWidth / KIOSK_WIDTH_PX, window.innerHeight / KIOSK_HEIGHT_PX));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return scale;
}

function StaffNotice() {
  const { state, dispatch, t } = useSession();
  useEffect(() => {
    if (!state.staffCalled) return;
    const id = window.setTimeout(
      () => dispatch({ type: 'callStaff', called: false }),
      STAFF_CALLED_NOTICE_MS,
    );
    return () => window.clearTimeout(id);
  }, [state.staffCalled, dispatch]);
  return state.staffCalled ? (
    <p className="k-notice" role="status">
      {t('help.staffCalled')}
    </p>
  ) : null;
}

function PaceNotice() {
  const { dispatch, t } = useSession();
  const { config } = useAdaptation();
  if (config.dialogue.journey === 'express') {
    return (
      <Button onClick={() => dispatch({ type: 'answerPace', answer: 'declined' })}>
        {t('pace.disable')}
      </Button>
    );
  }
  if (!config.dialogue.paceOffer) return null;
  return (
    <section className="card k-stack k-pace" aria-label={t('pace.question')}>
      <p>{t('pace.question')}</p>
      <div className="k-pace__actions">
        <Button onClick={() => dispatch({ type: 'answerPace', answer: 'accepted' })}>
          {t('pace.accept')}
        </Button>
        <Button onClick={() => dispatch({ type: 'answerPace', answer: 'declined' })}>
          {t('pace.decline')}
        </Button>
      </div>
    </section>
  );
}

function InactivityOverlay({ secondsLeft, stay }: { secondsLeft: number; stay: () => void }) {
  const { t } = useSession();
  return (
    <KioskDialog role="alertdialog" labelledBy="inactivity-title" data-inactivity-warning>
      <h2 id="inactivity-title">{t('inactivity.title')}</h2>
      <p>{t('inactivity.body', { seconds: secondsLeft })}</p>
      <Button variant="primary" onClick={stay} data-initial-focus>
        {t('inactivity.stay')}
      </Button>
    </KioskDialog>
  );
}

interface Props {
  step?: KioskStep;
  rail?: ReactNode;
  dock?: ReactNode;
  terminalActive?: boolean;
  automaticHelpEnabled?: boolean;
  nutrition?: 'choice' | 'toppings';
  inactivityPaused?: boolean;
  /** Question propre à l'écran, par-dessus toute la borne (l'inactivité reste au-dessus). */
  overlay?: ReactNode;
  /** Écran de choix de la langue : la barre du haut n'affiche que la langue choisie. */
  languageEntry?: { selected: Locale | null };
  /** wide : contenu pleine largeur (sans rail) ; bare : aucun cadre, l'écran gère sa mise en page (accueil). */
  variant?: 'default' | 'wide' | 'bare';
  children: ReactNode;
}

/**
 * Ossature de la borne : barre, étapes, rail, contenu, panier permanent, terminal.
 * Elle ne change JAMAIS d'un profil à l'autre ; seuls les contenus et variables de taille évoluent.
 */
export function KioskLayout({
  step,
  rail,
  dock,
  terminalActive = false,
  automaticHelpEnabled = true,
  nutrition,
  inactivityPaused = false,
  languageEntry,
  overlay,
  variant = 'default',
  children,
}: Props) {
  const scale = useFitScale();
  const [dialogLayer, setDialogLayer] = useState<HTMLDivElement | null>(null);
  const { state } = useSession();
  const { config } = useAdaptation();
  const endSession = useEndSession();
  const { pathname } = useLocation();
  const content = useScrollTopOnChange<HTMLElement>(state.customer?.id);
  const dietaryConfirmationOpen = useDietaryConfirmationOpen();
  const { tutorial } = useHelpTutorial();
  // Montré depuis un autre écran, le paiement ou la récupération se limite à un aperçu
  const helpPreview =
    (tutorial?.topic === 'payment' || tutorial?.topic === 'retrieve') &&
    tutorial.origin.path !== TOPIC_TARGETS[tutorial.topic].path;
  const hasCart = state.cart.length > 0;
  // Un réglage demandé ou refusé doit lui aussi être oublié si le client s'en va
  const hasDisplayMemory =
    Object.keys(state.display.requested).length > 0 || state.display.refused.length > 0;
  const { secondsLeft, stay } = useInactivity({
    timeoutMs: config.dialogue.inactivityTimeoutMs,
    warningMs: THRESHOLDS.inactivity.warningMs,
    enabled:
      !inactivityPaused &&
      !dietaryConfirmationOpen &&
      // Sur l'écran d'attente, seul un client qui a commencé (langue, panier, compte) est attendu
      (pathname !== KIOSK_PATHS.start ||
        hasCart ||
        hasDisplayMemory ||
        state.customer !== null ||
        state.language !== DEFAULT_LOCALE),
    onReset: endSession,
  });
  return (
    <NutritionDefault.Provider value={nutrition === 'toppings'}>
      <KioskDialogLayer.Provider value={dialogLayer}>
        <div className="kiosk-viewport">
          <div
            className="kiosk"
            data-density={config.presentation.density}
            data-profile={config.profile}
            data-help-topic={tutorial?.topic}
            data-help-preview={helpPreview ? true : undefined}
            style={{ ['--kiosk-scale' as string]: scale }}
          >
            <TopBar languageEntry={languageEntry} />
            <CameraIndicator />
            {step ? <StepIndicator current={step} /> : null}
            <div className="k-mid">
              {rail}
              <main
                ref={content}
                className={`k-content${variant === 'default' ? '' : ` k-content--${variant}`}`}
                lang={state.language}
              >
                {nutrition ? <NutritionControls /> : null}
                {nutrition ? <DietaryControls /> : null}
                {!languageEntry &&
                pathname !== '/kiosk/done' &&
                !tutorial &&
                !overlay &&
                secondsLeft === null ? (
                  <PaceNotice />
                ) : null}
                {children}
              </main>
              {secondsLeft === null ? (
                <KioskHelpHost automaticOffer={automaticHelpEnabled} />
              ) : null}
            </div>
            <HelpGuide />
            <TargetedHelp suspended={tutorial !== null || secondsLeft !== null} />
            {dock}
            <TerminalStrip active={terminalActive} />
            <StaffNotice />
            {overlay}
            {secondsLeft !== null ? (
              <InactivityOverlay secondsLeft={secondsLeft} stay={stay} />
            ) : null}
            <KioskDietaryConfirmation />
            <div ref={setDialogLayer} className="k-dialog-layer" />
          </div>
        </div>
      </KioskDialogLayer.Provider>
    </NutritionDefault.Provider>
  );
}
