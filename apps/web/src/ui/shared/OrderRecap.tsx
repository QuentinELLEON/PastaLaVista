import { cartTotals, describeLine } from '../../domain/cart/cart';
import { summarizePlate } from '../../domain/cart/plate';
import { formatPrice } from '../../shared/format';
import { useCatalog } from '../../state/CatalogProvider';
import { useSession } from '../../state/SessionProvider';
import { NutritionBadge } from './NutritionBadge';

/** Ce que contient la commande en ce moment : panier, puis assiette en cours de composition. */
export function OrderRecap() {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const cartLines = state.cart.map((line) => {
    const { totalCents, kcal, proteinG } = cartTotals([line], catalog);
    return {
      id: line.id,
      label: `${line.quantity} × ${describeLine(line, catalog).title}`,
      priceCents: totalCents,
      kcal,
      proteinG,
    };
  });
  const lines = [...cartLines, ...summarizePlate(state.plate, catalog)];

  if (lines.length === 0) return <p>{t('targetedHelp.recapEmpty')}</p>;
  return (
    <ul className="targeted-help__recap">
      {lines.map((line) => (
        <li key={line.id}>
          <span>
            {line.label}
            <NutritionBadge kcal={line.kcal} proteinG={line.proteinG} />
          </span>
          <b>{formatPrice(line.priceCents, state.language)}</b>
        </li>
      ))}
    </ul>
  );
}
