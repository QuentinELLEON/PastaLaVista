import { Fragment, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Locale } from '@pastalavista/shared';
import { useSession } from '../../state/SessionProvider';
import { requestedSettings } from '../../domain/session/displaySettings';
import { Icon, Logo } from '../shared/Icon';
import { KIOSK_PATHS } from './kioskPaths';
import { returnStateFrom } from './navigationState';

export type KioskStep = 'choose' | 'order' | 'pay';
const STEPS: readonly KioskStep[] = ['choose', 'order', 'pay'];

/** Barre du haut : logo, badge du client reconnu OU langue, accessibilité, aide. */
export function TopBar({ languageEntry }: { languageEntry?: { selected: Locale | null } }) {
  const { state, dispatch, t } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const highContrast = requestedSettings(state.display).highContrast ?? false;
  if (languageEntry) {
    return (
      <header className="k-top">
        <div className="k-logo">
          <Logo />
          {t('app.name')}
        </div>
        <span className="tool-btn k-language__current" aria-hidden="true">
          <Icon name="globe" />
          {languageEntry.selected?.toUpperCase()}
        </span>
      </header>
    );
  }
  return (
    <header className="k-top">
      <div className="k-logo">
        <Logo />
        {t('app.name')}
      </div>
      <div className="k-tools">
        {state.customer ? (
          <span className="tool-btn tool-btn--ok">
            <Icon name="check" size={30} strokeWidth={5} />
            {abbreviate(state.customer.displayName)}
          </span>
        ) : (
          <ToolButton
            label={t('tool.language')}
            onClick={() => navigate(KIOSK_PATHS.language, { state: returnStateFrom(location) })}
          >
            <Icon name="globe" />
            {state.language.toUpperCase()}
          </ToolButton>
        )}
        <ToolButton
          label={t('tool.accessibility')}
          pressed={highContrast}
          onClick={() => dispatch({ type: 'setHighContrast', enabled: !highContrast })}
        >
          <Icon name="accessibility" size={34} strokeWidth={3.5} />
        </ToolButton>
        <ToolButton
          label={t('tool.help')}
          pressed={state.helpRequested}
          onClick={() => dispatch({ type: 'requestHelp', requested: !state.helpRequested })}
        >
          <span style={{ fontSize: 'var(--text-34)' }} aria-hidden="true">
            ?
          </span>
        </ToolButton>
      </div>
    </header>
  );
}

/** « Jérémy Martin » -> « Jérémy M. » */
export function abbreviate(displayName: string): string {
  const [first, ...rest] = displayName.split(' ');
  const initial = rest[0]?.[0];
  return initial ? `${first} ${initial}.` : (first ?? displayName);
}

interface ToolButtonProps {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function ToolButton({ label, pressed, onClick, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      className="tool-btn"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** Choisir › Commander › Payer : étapes passées en vert (avec coche), étape active en rouge. */
export function StepIndicator({ current }: { current: KioskStep }) {
  const t = useSession().t;
  const currentIndex = STEPS.indexOf(current);
  return (
    <ol className="k-steps" aria-label={t('step.label')}>
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        return (
          <Fragment key={step}>
            <li aria-current={index === currentIndex ? 'step' : undefined} data-done={done}>
              {done ? '✓ ' : ''}
              {index + 1} {t(`step.${step}`)}
            </li>
            {index < STEPS.length - 1 ? (
              <li aria-hidden="true" className="k-steps__sep">
                ›
              </li>
            ) : null}
          </Fragment>
        );
      })}
    </ol>
  );
}

export interface RailEntry {
  id: string;
  label: string;
  icon?: Parameters<typeof Icon>[0]['name'];
  /** Étape numérotée (composition) : affiche le numéro ou la coche si terminée. */
  number?: number;
  done?: boolean;
}

interface RailProps {
  entries: RailEntry[];
  activeId: string;
  ariaLabel: string;
  onSelect: (id: string) => void;
}

/** Rail de gauche : catégories du menu OU étapes de composition (mêmes composants). */
export function CategoryRail({ entries, activeId, ariaLabel, onSelect }: RailProps) {
  const activeIndex = entries.findIndex((entry) => entry.id === activeId);
  return (
    <nav className="k-rail" aria-label={ariaLabel}>
      {entries.map((entry, index) => (
        <button
          key={entry.id}
          type="button"
          className="rail-item"
          data-done={entry.done ? 'true' : undefined}
          // Seules les étapes numérotées ont un ordre : les catégories du menu n'en ont pas
          data-sense-back={entry.number !== undefined && index < activeIndex ? 'rail' : undefined}
          aria-current={entry.id === activeId ? 'step' : undefined}
          onClick={() => onSelect(entry.id)}
        >
          {entry.number !== undefined ? (
            <span className="rail-item__badge">{entry.done ? '✓' : entry.number}</span>
          ) : entry.icon ? (
            <Icon name={entry.icon} size={52} />
          ) : null}
          {entry.label}
        </button>
      ))}
    </nav>
  );
}

/** Rappel du lecteur de carte physique ; vert quand le paiement est attendu. */
export function TerminalStrip({ active }: { active: boolean }) {
  const t = useSession().t;
  return (
    <footer className={`k-terminal${active ? ' k-terminal--active' : ''}`}>
      <span className="k-terminal__slot" aria-hidden="true" />
      {active ? t('pay.terminalActive') : t('pay.terminalIdle')}
    </footer>
  );
}

interface DockProps {
  variant: 'cart' | 'checkout';
  title?: string;
  /** Le titre porte le nombre d'articles : il est annoncé et s'anime quand il change. */
  announceTitle?: boolean;
  subtitle?: ReactNode;
  totalLabel: string;
  totalValue: string;
  children: ReactNode;
}

/**
 * Titre de la barre : un ajout se voit (le compteur grossit brièvement) et s'entend (zone
 * `status`). Rien ne s'anime à l'arrivée sur l'écran, seulement quand le contenu change.
 */
function DockTitle({ title, announce }: { title: string; announce: boolean }) {
  const initial = useRef(title);
  if (!announce) return <span className="k-dock__title">{title}</span>;
  return (
    <span className="k-dock__title" role="status">
      <span key={title} className={title === initial.current ? undefined : 'k-dock__bump'}>
        {title}
      </span>
    </span>
  );
}

/**
 * Barre d'action, toujours au même endroit avec les boutons critiques (retour, annuler, payer).
 * Pendant le choix, elle reste compacte : nombre d'articles et total, sans le détail des lignes,
 * qui n'apparaît qu'au récapitulatif avant paiement (L29).
 */
export function CartDock({
  variant,
  title,
  announceTitle = false,
  subtitle,
  totalLabel,
  totalValue,
  children,
}: DockProps) {
  if (variant === 'checkout') {
    return (
      <section className="k-dock k-dock--checkout" aria-label={title}>
        <div className="k-total">
          {totalLabel}
          <b>{totalValue}</b>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16 }}>{children}</div>
      </section>
    );
  }
  return (
    <section className="k-dock k-dock--compact" aria-label={title}>
      <div className="k-dock__head">
        {title ? <DockTitle title={title} announce={announceTitle} /> : null}
        {subtitle}
      </div>
      <div className="k-dock__row">
        <div className="k-total">
          {totalLabel}
          <b>{totalValue}</b>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16 }}>{children}</div>
      </div>
    </section>
  );
}
