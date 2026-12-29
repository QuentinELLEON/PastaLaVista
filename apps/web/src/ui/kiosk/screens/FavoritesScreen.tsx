import { ProductPhoto } from '../../shared/ProductPhoto';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { OrderLine } from '@pastalavista/shared';
import { useStepBoundary } from '../../../adaptation/provider/AdaptationProvider';
import { cartToInputs, describeLine } from '../../../domain/cart/cart';
import { favoriteTotals, rankDishes } from '../../../domain/cart/favorites';
import { dietaryIssue } from '../../../domain/catalog/dietary';
import { formatDate, formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useCartActions } from '../../hooks/useCartActions';
import { useFavorites } from '../../hooks/useFavorites';
import { Button } from '../../shared/Button';
import { orderCountLabel } from '../../shared/countLabels';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { FavoriteStar } from '../../shared/FavoriteStar';
import { InProgressCard, useInProgressOrder } from '../InProgressOrder';
import { KioskLayout } from '../KioskLayout';
import { KIOSK_PATHS } from '../kioskPaths';
import { returnStateFrom } from '../navigationState';

const HISTORY_TABS = [
  { id: 'mostOrdered', label: 'favorites.mostOrdered', hint: 'favorites.mostOrderedHint' },
  { id: 'history', label: 'favorites.history', hint: 'favorites.historyHint' },
] as const;
const TABS = [
  { id: 'chosen', label: 'favorites.chosen', hint: 'favorites.chosenHint' },
  HISTORY_TABS[1],
  HISTORY_TABS[0],
] as const;
type TabId = (typeof TABS)[number]['id'];

interface Entry {
  key: string;
  meta: string;
  lines: OrderLine[];
}

function FavoriteCard({
  entry,
  favorites,
  onReorder,
}: {
  entry: Entry;
  favorites: ReturnType<typeof useFavorites>;
  onReorder: () => void;
}) {
  const { state, t } = useSession();
  const catalog = useCatalog();
  const labels = entry.lines.map((line) => ({
    ...describeLine(line, catalog),
    // Une composition populaire n'a pas d'options : sa description dit ce qu'elle contient
    description: catalog.byId.get(line.productId)?.description ?? '',
  }));
  const name = labels.map((label) => label.title).join(' + ');
  const details = labels.map((label) => label.details || label.description).join(' · ');
  const totals = favoriteTotals(entry.lines, catalog);

  return (
    <li className="card k-favorite">
      {entry.lines.length === 1 && entry.lines[0] ? (
        <ProductPhoto productId={entry.lines[0].productId} size={94} />
      ) : null}
      <div className="k-favorite__text">
        {entry.meta ? <p className="k-favorite__meta">{entry.meta}</p> : null}
        <h2>{name}</h2>
        <p className="k-favorite__details">{details}</p>
        {totals ? <NutritionBadge kcal={totals.kcal} proteinG={totals.proteinG} /> : null}
        {entry.lines.map((line) => (
          <DietaryNotice
            key={line.id}
            issue={dietaryIssue(line, catalog.byId, state.dietaryFilters)}
          />
        ))}
        {favorites.authorized ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {entry.lines.map((line) => (
              <FavoriteStar
                key={line.id}
                name={describeLine(line, catalog).title}
                selected={favorites.isFavorite(line)}
                disabled={favorites.loading || favorites.busy}
                onToggle={() => void favorites.toggle(line)}
                kiosk
              />
            ))}
          </div>
        ) : null}
      </div>
      <div className="k-favorite__action">
        <b>
          {totals ? formatPrice(totals.totalCents, state.language) : t('favorites.unavailable')}
        </b>
        <Button
          variant="primary"
          disabled={!totals}
          aria-label={
            entry.meta
              ? t('favorites.reorderLabel', { name, meta: entry.meta })
              : t('favorites.reorderDish', { name })
          }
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
  const favorites = useFavorites();
  const [selected, setActive] = useState<TabId>('chosen');
  const tabs = useRef(new Map<TabId, HTMLButtonElement>());
  const inProgress = useInProgressOrder();

  if (!state.customer) return <Navigate to={KIOSK_PATHS.start} replace />;
  const orders = state.customer.recentOrders;
  const visibleTabs = favorites.authorized ? TABS : HISTORY_TABS;
  const activeTab = visibleTabs.find((tab) => tab.id === selected) ?? visibleTabs[0];
  const active = activeTab.id;

  const entries: Entry[] =
    active === 'chosen'
      ? favorites.items.map(({ id, line }) => ({
          key: id,
          meta: '',
          lines: [{ ...line, id }],
        }))
      : active === 'mostOrdered'
        ? rankDishes(orders).map(({ line, orderCount }) => ({
            key: line.id,
            meta: orderCountLabel(orderCount, state.language, t),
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
      ArrowLeft: (index + visibleTabs.length - 1) % visibleTabs.length,
      ArrowRight: (index + 1) % visibleTabs.length,
      Home: 0,
      End: visibleTabs.length - 1,
    }[event.key];
    const tab = target === undefined ? undefined : visibleTabs[target];
    if (!tab) return;
    event.preventDefault();
    setActive(tab.id);
    tabs.current.get(tab.id)?.focus();
  }

  const dock = (
    <section className="k-dock k-dock--checkout">
      <Button signal="back" onClick={() => navigate(KIOSK_PATHS.start)}>
        {t('favorites.backHome')}
      </Button>
    </section>
  );

  return (
    <KioskLayout step="choose" variant="wide" dock={dock} nutrition="choice">
      <h1 className="k-title">{t('favorites.title')}</h1>
      {inProgress ? <InProgressCard /> : null}
      <div className="k-tabs" role="tablist" aria-label={t('favorites.tabs')}>
        {visibleTabs.map((tab, index) => (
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
        <p className="k-subtitle">{t(activeTab.hint)}</p>
        {favorites.error ? (
          <div className="card k-stack k-empty">
            <p role="alert">{t('favorites.error')}</p>
            <Button onClick={favorites.retry}>{t('common.retry')}</Button>
          </div>
        ) : null}
        {active === 'chosen' && favorites.loading ? (
          <p className="k-status" role="status">
            {t('favorites.loading')}
          </p>
        ) : null}
        {active === 'chosen' && !favorites.loading && !favorites.error && entries.length === 0 ? (
          <div className="card k-stack k-empty">
            <p>{t('favorites.empty')}</p>
            <Button variant="primary" onClick={() => setActive('history')}>
              {t('favorites.goHistory')}
            </Button>
          </div>
        ) : null}
        <ul className="k-favorites">
          {entries.map((entry) => (
            <FavoriteCard
              key={entry.key}
              entry={entry}
              favorites={favorites}
              onReorder={() => reorder(entry.lines)}
            />
          ))}
        </ul>
      </section>
    </KioskLayout>
  );
}
