import type { ComposeStep } from '../../../domain/cart/plate';
import { KIOSK_PATHS } from '../kioskPaths';

/** Questions proposées par l'aide de la borne ; chacune montre la réponse sur l'écran concerné. */
export const HELP_TOPICS = ['sauce', 'portion', 'nutrition', 'payment', 'retrieve'] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

interface TopicTarget {
  path: string;
  /** Étape de composition à ouvrir (sujets liés à l'assiette). */
  plateStep?: ComposeStep;
}

export const TOPIC_TARGETS: Record<HelpTopic, TopicTarget> = {
  sauce: { path: KIOSK_PATHS.compose, plateStep: 'sauce' },
  portion: { path: KIOSK_PATHS.compose, plateStep: 'toppings' },
  nutrition: { path: KIOSK_PATHS.compose, plateStep: 'toppings' },
  payment: { path: KIOSK_PATHS.pay },
  retrieve: { path: KIOSK_PATHS.retrieve },
};

/** La question la plus probable selon l'écran où se trouve le client passe en tête de liste. */
export function orderTopics(pathname: string, plateStep: ComposeStep): HelpTopic[] {
  const recommended: HelpTopic =
    pathname === KIOSK_PATHS.pay
      ? 'payment'
      : pathname === KIOSK_PATHS.retrieve
        ? 'retrieve'
        : pathname === KIOSK_PATHS.compose && plateStep === 'toppings'
          ? 'portion'
          : 'sauce';
  return [recommended, ...HELP_TOPICS.filter((topic) => topic !== recommended)];
}
