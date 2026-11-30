import { formatNumber } from '../../shared/format';
import { useSession } from '../../state/SessionProvider';
import { useNutritionVisible } from './NutritionToggle';

interface Props {
  kcal: number;
  proteinG: number;
  slowCarbs?: boolean;
  label?: string;
}

/** kcal et protéines : l'information est portée par le texte (jamais par la couleur seule). */
export function NutritionBadge({ kcal, proteinG, slowCarbs, label }: Props) {
  const { state, t } = useSession();
  const visible = useNutritionVisible();
  if (!visible) return null;
  const text = t(state.proteinMode ? 'nutrition.proteinLine' : 'nutrition.line', {
    kcal: formatNumber(kcal, state.language),
    protein: formatNumber(proteinG, state.language),
  });
  return (
    <span className={`nutrition${slowCarbs ? ' nutrition--slow' : ''}`}>
      {label ? `${label} · ${text}` : text}
      {slowCarbs ? <span> · {t('nutrition.slowCarbs')}</span> : null}
    </span>
  );
}
