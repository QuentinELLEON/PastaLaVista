import { SENSING_CONFIG } from './sensing.config';

/** Observe un élément et signale ses entrées et sorties ; renvoie la fonction d'arrêt. */
export type VisibilityObserver = (
  element: Element,
  onChange: (visible: boolean) => void,
) => () => void;

/** Observation réelle ; sans IntersectionObserver (tests, vieux navigateur), rien n'est mesuré. */
export const observeWithIntersection: VisibilityObserver = (element, onChange) => {
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  const ratio = SENSING_CONFIG.sectionVisibleRatio;
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      // Une section plus haute que l'écran compte dès qu'elle en occupe la moitié
      const fillsView =
        entry.intersectionRect.height >= (entry.rootBounds?.height ?? Infinity) * ratio;
      onChange(entry.isIntersecting && (entry.intersectionRatio >= ratio || fillsView));
    },
    { threshold: [0, ratio] },
  );
  observer.observe(element);
  return () => observer.disconnect();
};
