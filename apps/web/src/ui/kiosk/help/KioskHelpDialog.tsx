import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAdaptation } from '../../../adaptation/provider/AdaptationProvider';
import { useSession } from '../../../state/SessionProvider';
import { Button } from '../../shared/Button';
import { NutritionToggle, useNutritionVisible } from '../../shared/NutritionToggle';
import { useHelpTutorial } from './HelpTutorialProvider';
import { orderTopics, type HelpTopic } from './helpTopics';

type Stage = 'offer' | 'questions';

interface OfferProps {
  guidedActive: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onSwitchOff: () => void;
  onCallStaff?: () => void;
}

function OfferActions({ guidedActive, onAccept, onDecline, onSwitchOff, onCallStaff }: OfferProps) {
  const t = useSession().t;
  return (
    <div className="k-help-dialog__actions">
      <Button variant="success" onClick={onAccept}>
        {t('kioskHelp.accept')}
      </Button>
      <Button data-help-dismiss onClick={onDecline}>
        {t('help.decline')}
      </Button>
      {onCallStaff ? <Button onClick={onCallStaff}>{t('help.callStaff')}</Button> : null}
      {guidedActive ? <Button onClick={onSwitchOff}>{t('help.switchOff')}</Button> : null}
    </div>
  );
}

function Questions({
  onPick,
  onClose,
}: {
  onPick: (topic: HelpTopic) => void;
  onClose: () => void;
}) {
  const { state, t } = useSession();
  const { pathname } = useLocation();
  return (
    <div className="k-help-dialog__questions">
      {orderTopics(pathname, state.plateStep).map((topic) => (
        <Button key={topic} data-help-topic-choice onClick={() => onPick(topic)}>
          {t(`kioskHelp.topic.${topic}`)}
        </Button>
      ))}
      <Button className="k-help-dialog__close" onClick={onClose}>
        {t('common.close')}
      </Button>
    </div>
  );
}

function HelpDialog({
  stage,
  offer,
  onPick,
  onClose,
}: {
  stage: Stage;
  offer: OfferProps;
  onPick: (topic: HelpTopic) => void;
  onClose: () => void;
}) {
  const { state, t } = useSession();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    const selector = stage === 'offer' ? '[data-help-dismiss]' : '[data-help-topic-choice]';
    dialog.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [stage]);

  const isOffer = stage === 'offer';
  return (
    <dialog
      ref={dialog}
      className="k-help-dialog"
      data-help-offer
      aria-labelledby="kiosk-help-title"
      aria-describedby="kiosk-help-description"
      lang={state.language}
      onCancel={(event) => {
        event.preventDefault();
        if (isOffer) offer.onDecline();
        else onClose();
      }}
    >
      <h2 id="kiosk-help-title">{isOffer ? t('help.title') : t('kioskHelp.questionsTitle')}</h2>
      <p id="kiosk-help-description">
        {isOffer ? t('kioskHelp.offerDescription') : t('kioskHelp.questionsDescription')}
      </p>
      <NutritionToggle />
      {isOffer ? <OfferActions {...offer} /> : <Questions onPick={onPick} onClose={onClose} />}
    </dialog>
  );
}

/**
 * Aide de la borne, ouverte par le bouton « ? » ou proposée quand une difficulté est détectée.
 * L'aide est PROPOSÉE, jamais imposée. Accepter l'offre automatique active en plus le mode guidé ;
 * une aide demandée par le client répond seulement à sa question.
 */
export function KioskHelpHost({ automaticOffer }: { automaticOffer: boolean }) {
  const { state, dispatch } = useSession();
  const { config, commitNow } = useAdaptation();
  const { start } = useHelpTutorial();
  const nutritionVisible = useNutritionVisible();
  const [browsing, setBrowsing] = useState(false);
  const offered = automaticOffer && config.dialogue.helpPrompt;

  if (!browsing && !offered && !state.helpRequested) return null;

  const answerOffer = (value: 'accepted' | 'declined') => {
    dispatch({ type: 'answerHelp', answer: value });
    commitNow(value === 'accepted' ? 'guided' : 'standard');
  };
  const closeRequest = () => dispatch({ type: 'requestHelp', requested: false });
  const close = () => {
    setBrowsing(false);
    closeRequest();
  };
  const callStaff = () => {
    if (offered) answerOffer('declined');
    else closeRequest();
    dispatch({ type: 'callStaff', called: true });
  };

  return (
    <HelpDialog
      stage={browsing ? 'questions' : 'offer'}
      offer={{
        guidedActive: config.profile === 'guided',
        onAccept: () => {
          setBrowsing(true);
          if (offered) answerOffer('accepted');
          else closeRequest();
        },
        onDecline: () => (offered ? answerOffer('declined') : close()),
        onSwitchOff: () => {
          answerOffer('declined');
          close();
        },
        onCallStaff: offered || config.dialogue.callStaffOffer ? callStaff : undefined,
      }}
      onPick={(topic) => {
        close();
        if (topic === 'nutrition' && !nutritionVisible) {
          dispatch({ type: 'setNutritionChoice', enabled: true });
        }
        start(topic);
      }}
      onClose={close}
    />
  );
}
