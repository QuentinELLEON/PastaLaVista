import { useEffect, useRef, useState } from 'react';
import type { PlateDraft } from '../../../domain/cart/plate';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { Button } from '../../shared/Button';
import { useHelpTutorial, type Tutorial } from './HelpTutorialProvider';
import { TOPIC_TARGETS } from './helpTopics';

/** Dernière garniture dont la quantité a changé depuis l'ouverture du tutoriel. */
function useChangedTopping(toppings: PlateDraft['toppings']) {
  const previous = useRef(toppings);
  const [changed, setChanged] = useState<{ id: string; quantity: number } | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = toppings;
    const ids = new Set([...Object.keys(before), ...Object.keys(toppings)]);
    const id = [...ids].find((candidate) => before[candidate] !== toppings[candidate]);
    if (id) setChanged({ id, quantity: toppings[id] ?? 0 });
  }, [toppings]);
  return changed;
}

function useGuideText({ topic }: Tutorial): string | null {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const changed = useChangedTopping(state.plate.toppings);
  const targetStep = TOPIC_TARGETS[topic].plateStep;
  // Le conseil ne s'affiche que sur l'étape dont il parle ; le bouton de retour, lui, reste
  if (targetStep && state.plateStep !== targetStep) return null;
  if (topic === 'sauce') {
    const sauce = state.plate.sauceId ? catalog.byId.get(state.plate.sauceId) : undefined;
    return sauce
      ? t('kioskHelp.guide.sauceCurrent', { name: sauce.name })
      : t('kioskHelp.guide.sauceEmpty');
  }
  if (topic === 'portion' && changed) {
    const name = catalog.byId.get(changed.id)?.name ?? changed.id;
    return changed.quantity > 0
      ? t('kioskHelp.guide.portionAdded', { count: changed.quantity, name })
      : t('kioskHelp.guide.portionRemoved', { name });
  }
  return t(`kioskHelp.guide.${topic}`);
}

function GuideBanner({ tutorial, onReturn }: { tutorial: Tutorial; onReturn: () => void }) {
  const t = useSession().t;
  const text = useGuideText(tutorial);
  return (
    <div className="k-guide">
      <p role="status">{text}</p>
      <Button variant="success" onClick={onReturn}>
        {t('kioskHelp.return')}
      </Button>
    </div>
  );
}

/** Bandeau de tutoriel : la consigne et, toujours au même endroit, le retour à la commande. */
export function HelpGuide() {
  const { tutorial, returnToOrder } = useHelpTutorial();
  return tutorial ? (
    <GuideBanner key={tutorial.topic} tutorial={tutorial} onReturn={returnToOrder} />
  ) : null;
}
