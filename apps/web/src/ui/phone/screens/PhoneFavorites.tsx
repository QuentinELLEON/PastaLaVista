import { ProductPhoto } from '../../shared/ProductPhoto';
import { useState, type KeyboardEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { cartToInputs, describeLine } from '../../../domain/cart/cart';
import { favoriteTotals } from '../../../domain/cart/favorites';
import { formatDate, formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useCartActions } from '../../hooks/useCartActions';
import { useFavorites } from '../../hooks/useFavorites';
import { Button } from '../../shared/Button';
import { FavoriteStar } from '../../shared/FavoriteStar';
import { PhoneLayout } from '../PhoneLayout';

const tabs = ['chosen', 'history'] as const;
type Tab = (typeof tabs)[number];

export function PhoneFavorites() {
  const { state, t } = useSession();
  const [active, setActive] = useState<Tab>('chosen');
  const favorites = useFavorites();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const { addInputLines } = useCartActions();
  if (!state.customer || !state.sessionToken) return <Navigate to="/m" replace />;

  const entries =
    active === 'chosen'
      ? favorites.items.map(({ id, line }) => ({
          id,
          meta: null,
          lines: [{ ...line, id }],
        }))
      : state.customer.recentOrders.map(({ id, createdAt, lines }) => ({
          id,
          meta: formatDate(createdAt, state.language),
          lines,
        }));

  function changeTab(event: KeyboardEvent, other: Tab) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    setActive(other);
    document.getElementById(`phone-favorites-${other}`)?.focus();
  }

  return (
    <PhoneLayout
      dietary
      footer={
        <Button block onClick={() => navigate('/m')}>
          {t('favorites.backHome')}
        </Button>
      }
    >
      <h1 className="p-title">{t('favorites.title')}</h1>
      <div className="p-seg" role="tablist" aria-label={t('favorites.tabs')}>
        {tabs.map((tab, index) => (
          <button
            key={tab}
            id={`phone-favorites-${tab}`}
            type="button"
            role="tab"
            tabIndex={active === tab ? 0 : -1}
            aria-controls="phone-favorites-panel"
            aria-selected={active === tab}
            onKeyDown={(event) => changeTab(event, tabs[1 - index]!)}
            onClick={() => setActive(tab)}
            style={{ minHeight: 44 }}
          >
            {t(`favorites.${tab}`)}
          </button>
        ))}
      </div>
      {favorites.error ? (
        <section className="p-card">
          <p role="alert">{t('favorites.error')}</p>
          <Button block onClick={favorites.retry}>
            {t('common.retry')}
          </Button>
        </section>
      ) : null}
      <div
        role="tabpanel"
        id="phone-favorites-panel"
        aria-labelledby={`phone-favorites-${active}`}
        style={{ display: 'grid', gap: 12 }}
      >
        {active === 'chosen' && favorites.loading ? (
          <p role="status">{t('favorites.loading')}</p>
        ) : null}
        {active === 'chosen' && !favorites.loading && !favorites.error && entries.length === 0 ? (
          <section className="p-card">
            <p>{t('favorites.empty')}</p>
            <Button block variant="primary" onClick={() => setActive('history')}>
              {t('favorites.goHistory')}
            </Button>
          </section>
        ) : null}
        {entries.map((entry) => {
          const totals = favoriteTotals(entry.lines, catalog);
          return (
            <section key={entry.id} className="p-card">
              {entry.meta ? <h2 className="p-sub">{entry.meta}</h2> : null}
              {entry.lines.map((line) => {
                const { title, details } = describeLine(line, catalog);
                return (
                  <div key={line.id} className="favorite-line">
                    <ProductPhoto productId={line.productId} size={58} />
                    <div>
                      <b>{title}</b>
                      {details ? <p className="p-sub">{details}</p> : null}
                    </div>
                    <FavoriteStar
                      name={title}
                      selected={favorites.isFavorite(line)}
                      disabled={favorites.loading || favorites.busy}
                      onToggle={() => void favorites.toggle(line)}
                    />
                  </div>
                );
              })}
              <p>
                {totals
                  ? formatPrice(totals.totalCents, state.language)
                  : t('favorites.unavailable')}
              </p>
              <Button
                block
                variant="primary"
                disabled={!totals}
                onClick={() => {
                  addInputLines(cartToInputs(entry.lines), () => navigate('/m/recap'));
                }}
              >
                {t('favorites.reorder')}
              </Button>
            </section>
          );
        })}
      </div>
    </PhoneLayout>
  );
}
