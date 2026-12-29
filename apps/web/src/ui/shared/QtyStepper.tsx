import type { DisabledCondition } from '../../adaptation/rules/targetedHelp.data';

const MAX_REACHED: DisabledCondition = 'max-quantity';

interface Props {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  decreaseLabel: string;
  increaseLabel: string;
}

/** Sélecteur de quantité : vrais boutons nommés (lecteurs d'écran), cibles >= 44 px (borne : 72 px). */
export function QtyStepper({
  value,
  onChange,
  min = 0,
  max = 20,
  decreaseLabel,
  increaseLabel,
}: Props) {
  return (
    <div className="qty" role="group" data-sense-repeatable>
      <button
        type="button"
        className="qty__btn"
        aria-label={decreaseLabel}
        data-remove-line={value === 1 && min === 0 ? true : undefined}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span className="qty__value" aria-live="polite">
        <span key={value}>{value}</span>
      </span>
      <button
        type="button"
        className="qty__btn"
        aria-label={increaseLabel}
        disabled={value >= max}
        data-sense-condition={value >= max ? MAX_REACHED : undefined}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
