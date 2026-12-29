import type { ReactNode } from 'react';
import { NutritionBadge } from './NutritionBadge';
import { ParmesanBadge } from './KitchenArt';
import { QtyStepper } from './QtyStepper';

interface Props {
  name: string;
  description?: string;
  priceLabel?: string;
  art: ReactNode;
  selected: boolean;
  nutrition?: { kcal: number; proteinG: number; slowCarbs?: boolean };
  notice?: ReactNode;
  /** Défini pour un choix multiple avec quantité (garnitures, extras). */
  quantity?: number;
  onSelect?: () => void;
  onQuantityChange?: (next: number) => void;
  decreaseLabel?: string;
  increaseLabel?: string;
}

/**
 * Ligne de choix large (mode guidé sur la borne, liste du smartphone) : visuel, description,
 * nutrition selon la préférence courante, quantité au pouce.
 */
export function OptionRow({
  name,
  description,
  priceLabel,
  art,
  selected,
  nutrition,
  notice,
  quantity,
  onSelect,
  onQuantityChange,
  decreaseLabel = '',
  increaseLabel = '',
}: Props) {
  const content = (
    <>
      {art}
      <span className="option-row__text">
        <span className="option-row__name">
          {name}
          {selected ? <span aria-hidden="true"> ✓</span> : null}
        </span>
        {description || priceLabel ? (
          <span className="option-row__desc">
            {quantity !== undefined && priceLabel ? <ParmesanBadge /> : null}
            {description}
            {priceLabel ? <span className="option-price"> {priceLabel}</span> : null}
          </span>
        ) : null}
        {nutrition ? (
          <NutritionBadge
            kcal={nutrition.kcal}
            proteinG={nutrition.proteinG}
            slowCarbs={nutrition.slowCarbs}
          />
        ) : null}
        {notice}
      </span>
    </>
  );
  return (
    <div className={`option-row${selected ? ' option-row--selected' : ''}`}>
      {onSelect ? (
        <button
          type="button"
          className="option-row__select"
          aria-pressed={selected}
          onClick={onSelect}
        >
          {content}
        </button>
      ) : (
        <div className="option-row__select">{content}</div>
      )}
      {quantity !== undefined && onQuantityChange ? (
        <QtyStepper
          value={quantity}
          onChange={onQuantityChange}
          decreaseLabel={decreaseLabel}
          increaseLabel={increaseLabel}
        />
      ) : null}
    </div>
  );
}
