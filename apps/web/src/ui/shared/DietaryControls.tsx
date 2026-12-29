import { useId, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate, type Location } from 'react-router-dom';
import { ALLERGEN_CODES } from '@pastalavista/shared';
import { useUiConfig } from '../../adaptation/provider/AdaptationProvider';
import { DIET_FILTERS, EMPTY_DIETARY_FILTERS } from '../../shared/dietary';
import { useSession } from '../../state/SessionProvider';
import { KioskDialog } from '../kiosk/KioskDialog';
import { Button } from './Button';
import { DietaryIcon } from './DietaryIcon';
import { PinoAssistant } from './PinoAssistant';

function toggle<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

// Une entrée d'historique pour le retour système, sans stocker les préférences.
export function dietaryOrigin(location: Location): string | undefined {
  const key: unknown = location.state?.dietaryOrigin;
  return typeof key === 'string' ? key : undefined;
}

function DietaryOptions() {
  const {
    state: { dietaryFilters: filters },
    dispatch,
    t,
  } = useSession();
  const { dialogue } = useUiConfig();
  const guided = dialogue.journey === 'guided';
  return (
    <div className="diet-picker__scroll">
      {guided || dialogue.helpPrompt ? (
        <p className="diet-picker__guide">
          <PinoAssistant pose={guided ? 'guide' : 'help'} />
          {t('diet.guide')}
        </p>
      ) : null}
      <p className="diet-picker__notice">{t('diet.demo')}</p>
      <fieldset>
        <legend>{t('diet.avoid')}</legend>
        <div className="diet-grid">
          {ALLERGEN_CODES.map((code) => (
            <label key={code}>
              <input
                type="checkbox"
                checked={filters.avoidedAllergens.includes(code)}
                onChange={() =>
                  dispatch({
                    type: 'setDietaryFilters',
                    filters: {
                      ...filters,
                      avoidedAllergens: toggle(filters.avoidedAllergens, code),
                    },
                  })
                }
              />
              <DietaryIcon code={code} />
              <span>{t(`diet.allergen.${code}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t('diet.diets')}</legend>
        <div className="diet-grid diet-grid--diets">
          {DIET_FILTERS.map((diet) => (
            <label key={diet}>
              <input
                type="checkbox"
                checked={filters.diets.includes(diet)}
                onChange={() =>
                  dispatch({
                    type: 'setDietaryFilters',
                    filters: { ...filters, diets: toggle(filters.diets, diet) },
                  })
                }
              />
              <span>{t(`diet.tag.${diet}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function FilterDialog({
  kiosk,
  count,
  close,
}: {
  kiosk: boolean;
  count: number;
  close: () => void;
}) {
  const { dispatch, t } = useSession();
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, []);
  const content = (
    <>
      <div className="diet-picker__head">
        <h2 id={title}>{t('diet.allergensAccess')}</h2>
        <button
          type="button"
          className="diet-close"
          data-initial-focus
          aria-label={t('common.close')}
          onClick={close}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M5 5l14 14M19 5 5 19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <DietaryOptions />
      <div className="diet-picker__actions">
        <button
          className="diet-clear"
          type="button"
          disabled={!count}
          onClick={() => dispatch({ type: 'setDietaryFilters', filters: EMPTY_DIETARY_FILTERS })}
        >
          {t('diet.clear')}
        </button>
        <Button variant="primary" onClick={close}>
          {t('diet.done')}
          <span aria-live="polite">{count ? ` (${count})` : ''}</span>
        </Button>
      </div>
    </>
  );
  if (kiosk)
    return (
      <KioskDialog
        labelledBy={title}
        className="diet-picker"
        data-sense-ignore
        data-history-overlay
        onCancel={close}
      >
        {content}
      </KioskDialog>
    );
  return (
    <dialog
      ref={dialog}
      data-sense-ignore
      data-history-overlay
      className="diet-picker"
      aria-labelledby={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      {content}
    </dialog>
  );
}

export function DietaryControls({ kiosk = false }: { kiosk?: boolean }) {
  const {
    state: { dietaryFilters: filters },
    t,
  } = useSession();
  const { content } = useUiConfig();
  const location = useLocation();
  const navigate = useNavigate();
  const open = !!dietaryOrigin(location);
  const trigger = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const labels = [
    ...filters.avoidedAllergens.map((code) => t(`diet.allergen.${code}`)),
    ...filters.diets.map((diet) => t(`diet.tag.${diet}`)),
  ];
  const count = labels.length;
  const maxLabels = 2;
  const summary =
    labels.slice(0, maxLabels).join(' · ') + (count > maxLabels ? ` +${count - maxLabels}` : '');
  useLayoutEffect(() => {
    if (!open) return;
    closing.current = false;
    const opener = trigger.current;
    const main = opener?.closest('.phone,.kiosk')?.querySelector('main');
    const position = main?.scrollTop ?? 0;
    return () => {
      opener?.focus({ preventScroll: true });
      if (main) main.scrollTop = position;
    };
  }, [open]);
  function close() {
    if (closing.current) return;
    closing.current = true;
    navigate(-1);
  }
  return (
    <>
      <div className="diet-access" data-sense-ignore data-promoted={content.dietaryControls}>
        <button
          ref={trigger}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(event) => {
            if (open) return;
            event.currentTarget.focus({ preventScroll: true });
            navigate(
              { pathname: location.pathname, search: location.search, hash: location.hash },
              {
                state: { ...location.state, dietaryOrigin: location.key },
                preventScrollReset: true,
              },
            );
          }}
        >
          <DietaryIcon code="gluten" />
          <span className="diet-access__label">{t('diet.allergensAccess')}</span>
          {count > 0 ? (
            <>
              <b>{count}</b>
              <span className="diet-access__summary">{summary}</span>
            </>
          ) : null}
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M9 5l7 7-7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      {open ? <FilterDialog kiosk={kiosk} count={count} close={close} /> : null}
    </>
  );
}
