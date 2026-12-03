import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

/**
 * Couche des boîtes de dialogue de la borne, dernier enfant du cadre `.kiosk`.
 * Une boîte ouverte par `showModal()` irait dans la *top layer* du navigateur, hors du cadre mis à
 * l'échelle : elle déborderait de la borne dès que la fenêtre n'a pas ses proportions.
 */
export const KioskDialogLayer = createContext<HTMLElement | null>(null);

/** Seule la boîte du dessus reste atteignable : le reste de la borne et les boîtes dessous sont inertes. */
function syncModality(layer: HTMLElement, closing?: Element): void {
  const dialogs = Array.from(layer.children).filter((dialog) => dialog !== closing);
  const top = dialogs.at(-1);
  for (const element of Array.from(layer.parentElement?.children ?? [])) {
    if (element !== layer && element instanceof HTMLElement) element.inert = top !== undefined;
  }
  for (const dialog of dialogs) {
    if (dialog instanceof HTMLElement) dialog.inert = dialog !== top;
  }
}

/** Marque l'élément focalisé à l'ouverture quand `initialFocus` n'est pas donné (sinon la boîte). */
const INITIAL_FOCUS_SELECTOR = '[data-initial-focus]';

type DataAttributes = { [name: `data-${string}`]: string | boolean | undefined };

interface Props extends DataAttributes {
  labelledBy: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  /** Classe de la boîte ; par défaut la boîte centrée de la borne. */
  className?: string;
  lang?: string;
  /** Élément à focaliser à l'ouverture ou quand le sélecteur change. */
  initialFocus?: string;
  /** Fond léger pour une simple proposition, foncé pour une question qui bloque la suite. */
  backdrop?: 'dim' | 'light';
  /** Échap ; sans gestionnaire, la boîte ne se ferme pas au clavier (avertissement d'inactivité). */
  onCancel?: () => void;
  children: ReactNode;
}

/**
 * Boîte de dialogue modale DANS le cadre de la borne : fond grisé limité aux 810 × 1440 px, même
 * mise à l'échelle que le reste, focus rendu à l'élément d'origine à la fermeture.
 * Les attributs `data-*` vont sur le fond, pour que ses appuis suivent la même règle que la boîte.
 */
export function KioskDialog({
  labelledBy,
  describedBy,
  role = 'dialog',
  className = 'k-modal',
  lang,
  initialFocus,
  backdrop = 'dim',
  onCancel,
  children,
  ...data
}: Props) {
  const layer = useContext(KioskDialogLayer);
  const overlay = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // Lu au premier rendu : après le montage, le focus est déjà dans la boîte
  const [opener] = useState(() => document.activeElement);

  useLayoutEffect(() => {
    const element = overlay.current;
    if (!layer || !element) return;
    syncModality(layer);
    return () => {
      syncModality(layer, element);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [layer, opener]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    // `autoFocus` ne suffit pas : le double montage du mode strict rend le focus à l'élément d'origine
    const target = element.querySelector<HTMLElement>(initialFocus ?? INITIAL_FOCUS_SELECTOR);
    if (target) target.focus();
    else if (!element.contains(document.activeElement)) element.focus();
  }, [layer, initialFocus]);

  if (!layer) return null;

  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !onCancel) return;
    event.stopPropagation();
    onCancel();
  };

  return createPortal(
    <div
      ref={overlay}
      className={`k-overlay${backdrop === 'light' ? ' k-overlay--light' : ''}`}
      onKeyDown={cancelOnEscape}
      {...data}
    >
      <div
        ref={box}
        className={className}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        lang={lang}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    layer,
  );
}
