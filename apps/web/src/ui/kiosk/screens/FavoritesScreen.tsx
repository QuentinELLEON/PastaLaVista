import { useRef, useState, type KeyboardEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { OrderLine } from '@pastalavista/shared';
import { useStepBoundary } from '../../../adaptation/provider/AdaptationProvider';
import { cartToInputs, cartTotals, describeLine } from '../../../domain/cart/cart';
import { rankDishes } from '../../../domain/cart/favorites';
import { dietaryIssue } from '../../../domain/catalog/dietary';
import { formatDate, formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useCartActions } from '../../hooks/useCartActions';
import { Button } from '../../shared/Button';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { InProgressCard, useInProgressOrder } from '../InProgressOrder';
import { KioskLayout } from '../KioskLayout';
import { KIOSK_PATHS } from '../kioskPaths';
import { returnStateFrom } from '../navigationState';

const TABS = [
  { id: 'mostOrdered', label: 'favorites.mostOrdered', hint: 'favorites.mostOrderedHint' },
  { id: 'history', label: 'favorites.history', hint: 'favorites.historyHint' },
] as const;
type TabId = (typeof TABS)[number]['id'];

interface Entry {
  key: string;
  meta: string;
  lines: OrderLine[];
}

function FavoriteCard({ entry, onReorder }: { entry: Entry; onReorder: () => void }) {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const labels = entry.lines.map((line) => ({
    ...describeLine(line, catalog),
    // Une composition populaire n'a pas d'options : sa description dit ce qu'elle contient
    description: catalog.byId.get(line.productId)?.description ?? '',
  }));
  const name = labels.map((label) => label.title).join(' + ');
  const details = labels.map((label) => label.details || label.description).join(' · ');
  const totals = cartTotals(entry.lines, catalog);

  return (
    <li className="card k-favorite">
      <div className="k-favorite__text">
        <p className="k-favorite__meta">{entry.meta}</p>
        <h2>{name}</h2>
        <p className="k-favorite__details">{details}</p>
        <NutritionBadge kcal={totals.kcal} proteinG={totals.proteinG} />
        {entry.lines.map((line) => (
          <DietaryNotice
            key={line.id}
            issue={dietaryIssue(line, catalog.byId, state.dietaryFilters)}
          />
        ))}
      </div>
      <div className="k-favorite__action">
        <b>{formatPrice(totals.totalCents, state.language)}</b>
        <Button
          variant="primary"
          aria-label={t('favorites.reorderLabel', { name, meta: entry.meta })}
          onClick={onReorder}
        >
          {t('favorites.reorder')}
        </Button>
      </div>
    </li>
  );
}

/** Mes favoris (habitué reconnu) : plats les plus commandés et dernières commandes, à reprendre d'un appui. */
export function FavoritesScreen() {
  useStepBoundary('menu');
  const { state, t } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const { addInputLines } = useCartActions();
  const [active, setActive] = useState<TabId>('mostOrdered');
  const tabs = useRef(new Map<TabId, HTMLButtonElement>());
  const inProgress = useInProgressOrder();

  if (!state.customer) return <Navigate to={KIOSK_PATHS.home} replace />;
  const orders = state.customer.recentOrders;

  const entries: Entry[] =
    active === 'mostOrdered'
      ? rankDishes(orders).map(({ line, orderCount }) => ({
          key: line.id,
          meta: t('favorites.orderCount', { count: orderCount }),
          lines: [line],
        }))
      : orders.map((order) => ({
          key: order.id,
          meta: formatDate(order.createdAt, state.language),
          lines: order.lines,
        }));

  function reorder(lines: OrderLine[]) {
    addInputLines(cartToInputs(lines), () =>
      navigate(KIOSK_PATHS.pay, { state: returnStateFrom(location) }),
    );
  }

  // Navigation clavier d'une liste d'onglets : flèches, Début et Fin
  function onTabKey(event: KeyboardEvent, index: number) {
    const target = {
      ArrowLeft: (index + TABS.length - 1) % TABS.length,
      ArrowRight: (index + 1) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    const tab = target === undefined ? undefined : TABS[target];
    if (!tab) return;
    event.preventDefault();
    setActive(tab.id);
    tabs.current.get(tab.id)?.focus();
  }

  const dock = (
    <section className="k-dock k-dock--checkout">
      <Button signal="back" onClick={() => navigate(KIOSK_PATHS.home)}>
        {t('favorites.backHome')}
      </Button>
    </section>
  );

  return (
    <KioskLayout step="choose" variant="wide" dock={dock} nutrition="choice">
      <h1 className="k-title">{t('favorites.title')}</h1>
      {inProgress ? <InProgressCard /> : null}
      <div className="k-tabs" role="tablist" aria-label={t('favorites.tabs')}>
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              if (element) tabs.current.set(tab.id, element);
              else tabs.current.delete(tab.id);
            }}
            type="button"
            role="tab"
            id={`favorites-tab-${tab.id}`}
            className="k-tabs__tab"
            aria-selected={active === tab.id}
            aria-controls="favorites-panel"
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => onTabKey(event, index)}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>
      <section
        id="favorites-panel"
        role="tabpanel"
        aria-labelledby={`favorites-tab-${active}`}
        tabIndex={0}
      >
        <p className="k-subtitle">{t(TABS.find((tab) => tab.id === active)!.hint)}</p>
        <ul className="k-favorites">
          {entries.map((entry) => (
            <FavoriteCard key={entry.key} entry={entry} onReorder={() => reorder(entry.lines)} />
          ))}
        </ul>
      </section>
    </KioskLayout>
  );
}
