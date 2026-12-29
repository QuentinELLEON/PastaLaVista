import { PennePanel, PastaArt } from '../../shared/KitchenArt';
import { PinoAssistant } from '../../shared/PinoAssistant';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isBundleKind, type ProductDto } from '@pastalavista/shared';
import { useStepBoundary, useUiConfig } from '../../../adaptation/provider/AdaptationProvider';
import { EMPTY_CART } from '../../../adaptation/rules/targetedHelp.data';
import { cartItemCount, cartTotals, describeLine } from '../../../domain/cart/cart';
import {
  COMPOSE_CATEGORY_ID,
  POPULAR_CATEGORY_ID,
  menuCategories,
  productsOfCategory,
} from '../../../domain/catalog/catalog';
import { DEMO_ACCOUNTS } from '../../../mock/demoAccounts';
import { useSectionSensing } from '../../../sensing/interaction/InteractionContext';
import { formatPrice } from '../../../shared/format';
import { useCatalog } from '../../../state/CatalogProvider';
import { useSession } from '../../../state/SessionProvider';
import { useCartActions } from '../../hooks/useCartActions';
import { dietaryIssue, productLine } from '../../../domain/catalog/dietary';
import { DietaryNotice } from '../../shared/DietaryNotice';
import { AffinitySuggestions } from '../../shared/AffinitySuggestions';
import { AfterAddSuggestion } from '../../shared/AfterAddSuggestion';
import { suggestionWhyKey } from '../../shared/SuggestionOffer';
import { FOR_YOU_TAB_ID, useSuggestions } from '../../hooks/useSuggestions';
import { useAffinityStepBoundary } from '../../hooks/AffinityObservation';
import { sortByProtein } from '../../../suggestion/affinity';
import { ProductPhoto } from '../../shared/ProductPhoto';
import { RevealedAlert } from '../../shared/RevealedAlert';
import { Button } from '../../shared/Button';
import { LanguageGrid } from '../../shared/LanguageGrid';
import { NutritionBadge } from '../../shared/NutritionBadge';
import { PhoneInProgressCard } from '../PhoneInProgressCard';
import { PhoneLayout } from '../PhoneLayout';
import { useDemoLogin } from '../phoneHooks';

function ModeSwitch() {
  const { state, dispatch, t } = useSession();
  return (
    <div className="p-seg" role="group" aria-label={t('mode.question')}>
      {(['dine-in', 'takeaway'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={state.mode === mode}
          onClick={() => dispatch({ type: 'setMode', mode })}
        >
          {mode === 'dine-in' ? t('mode.dineIn') : t('mode.takeaway')}
        </button>
      ))}
    </div>
  );
}

/** `note` : pourquoi le plat est suggéré, sur l'onglet « Pour vous » (jamais une étiquette du client). */
export function ProductRow({ product, note }: { product: ProductDto; note?: string }) {
  const { state, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const { addProduct } = useCartActions();
  const totals = cartTotals(
    [{ id: 'p', productId: product.id, quantity: 1, extraXl: false, options: [] }],
    catalog,
  );
  return (
    <div className="p-row">
      <ProductPhoto productId={product.id} size={56} />
      <span className="p-row__text">
        <span className="p-row__name">{product.name}</span>
        {note ? <span className="suggestion-why">{note}</span> : null}
        <span className="p-row__desc">
          {config.content.showDescriptions || isBundleKind(product.kind) ? product.description : ''}
        </span>
        <NutritionBadge kcal={totals.kcal} proteinG={totals.proteinG} />
        <DietaryNotice
          issue={dietaryIssue(productLine(product.id), catalog.byId, state.dietaryFilters)}
        />
        <b>{formatPrice(product.priceCents, state.language)}</b>
      </span>
      <button
        type="button"
        className="p-add"
        aria-label={t('recipe.add') + ' ' + product.name}
        onClick={() => addProduct(product)}
      >
        {t('recipe.add')}
      </button>
    </div>
  );
}

/** Accueil réduit du smartphone : bonjour, sur place / à emporter, habituelle, plats populaires. */
export function PhoneHome() {
  useStepBoundary('home');
  const { state, dispatch, t } = useSession();
  const config = useUiConfig();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const { addUsualOrder, startPlateFrom } = useCartActions();
  const { login, busy, error } = useDemoLogin();
  const usual = state.customer?.usualOrder?.lines[0];
  const usualTotals = usual ? cartTotals([usual], catalog) : null;
  const populars = productsOfCategory(catalog, POPULAR_CATEGORY_ID);
  const count = cartItemCount(state.cart);

  return (
    <PhoneLayout
      nutrition="choice"
      footer={
        count > 0 ? (
          <Button variant="primary" block onClick={() => navigate('/m/recap')}>
            {t('phone.viewOrder')} · {count}
          </Button>
        ) : undefined
      }
    >
      {state.customer ? (
        <h1 className="p-title">
          {t('phone.helloName', { name: state.customer.displayName.split(' ')[0] ?? '' })}
        </h1>
      ) : (
        <div className="phone-hero">
          <ProductPhoto productId="comp-classique" variant="hero" />
          <h1 className="p-title">{t('home.tagline')}</h1>
          <PinoAssistant pose="welcome" />
        </div>
      )}
      <ModeSwitch />
      <PhoneInProgressCard />
      {state.sessionToken ? (
        <Button block onClick={() => navigate('/m/favorites')}>
          {t('favorites.title')}
        </Button>
      ) : null}

      {config.content.showUsualFirst && usual && usualTotals ? (
        <section className="p-card" aria-label={t('home.usual')}>
          <h2 style={{ fontSize: 'var(--text-18)' }}>{t('home.usual')}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ProductPhoto productId={usual.productId} size={56} />
            <div style={{ flex: 1 }}>
              <p className="p-row__name">{describeLine(usual, catalog).title}</p>
              <p className="p-row__desc">{describeLine(usual, catalog).details}</p>
              <NutritionBadge kcal={usualTotals.kcal} proteinG={usualTotals.proteinG} />
              <DietaryNotice issue={dietaryIssue(usual, catalog.byId, state.dietaryFilters)} />
            </div>
            <b>{formatPrice(usualTotals.totalCents, state.language)}</b>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button
              variant="primary"
              grow
              onClick={() => {
                addUsualOrder(() => navigate('/m/recap'));
              }}
            >
              {t('home.usualOneTouch')}
            </Button>
            <Button
              onClick={() => {
                startPlateFrom(usual);
                navigate('/m/compose');
              }}
            >
              {t('home.modify')}
            </Button>
          </div>
        </section>
      ) : null}

      {config.dialogue.chatbotOffer ? (
        <Button block onClick={() => navigate('/m/chat')}>
          {t('phone.chatEntry')}
        </Button>
      ) : null}

      <h2 style={{ fontSize: 'var(--text-20)' }}>{t('home.popular')}</h2>
      {populars.map((product) => (
        <ProductRow key={product.id} product={product} />
      ))}
      <Button block onClick={() => navigate('/m/compose')}>
        {t('menu.composeTile')}
      </Button>
      <Button block onClick={() => navigate('/m/menu')}>
        {t('phone.menu')}
      </Button>

      {state.customer ? (
        <Button block onClick={() => dispatch({ type: 'logout' })}>
          {t('phone.logout')}
        </Button>
      ) : (
        <section className="p-card" aria-label={t('phone.demoLogin')}>
          <h2 style={{ fontSize: 'var(--text-16)' }}>{t('phone.demoLogin')}</h2>
          <p className="p-sub">{t('phone.demoLoginHint')}</p>
          {DEMO_ACCOUNTS.map((account) => (
            <Button key={account.id} disabled={busy} onClick={() => void login(account.id)}>
              {t('phone.loginAs', { name: account.firstName })}
            </Button>
          ))}
          <RevealedAlert message={error} className="p-error" />
        </section>
      )}
      <LanguageGrid
        value={state.language}
        onChange={(language) => dispatch({ type: 'setLanguage', language })}
      />
    </PhoneLayout>
  );
}

/** Menu en une colonne : catégories en pastilles, produits en liste. */
export function PhoneMenu() {
  useStepBoundary('menu');
  const { state, t } = useSession();
  const catalog = useCatalog();
  const navigate = useNavigate();
  // Même onglet d'arrivée que sur la borne : « Pour vous » (L34)
  const [active, setActive] = useState(FOR_YOU_TAB_ID);
  const forYouActive = active === FOR_YOU_TAB_ID;
  const forYou = useSuggestions('for-you', { enabled: forYouActive });
  const count = cartItemCount(state.cart);
  const categories = menuCategories(catalog);
  const choices = forYouActive
    ? forYou.flatMap((suggestion) => suggestion.products)
    : productsOfCategory(catalog, active);
  const products = state.proteinMode ? sortByProtein(choices, catalog) : choices;
  const whyById = new Map(
    forYou.map((suggestion) => [suggestion.products[0]?.id, suggestionWhyKey(suggestion)]),
  );
  const sectionRef = useSectionSensing(`menu:${active}`);
  useAffinityStepBoundary(`menu:${active}`);
  return (
    <PhoneLayout
      nutrition="choice"
      footer={
        <>
          <strong className="bar-amount" key={count}>
            {count > 0 ? <PastaArt /> : null}
            {formatPrice(cartTotals(state.cart, catalog).totalCents, state.language)}
          </strong>
          <Button signal="back" onClick={() => navigate('/m')}>
            {t('common.back')}
          </Button>
          <Button
            variant="primary"
            grow
            disabled={count === 0}
            data-sense-condition={count === 0 ? EMPTY_CART : undefined}
            onClick={() => navigate('/m/recap')}
          >
            {t('phone.viewOrder')} · {count}
          </Button>
        </>
      }
    >
      <h1 className="p-title">{t('recipe.menu')}</h1>
      <div className="chips" style={{ padding: 0 }} role="group" aria-label={t('menu.categories')}>
        <button
          type="button"
          className="chip"
          aria-pressed={forYouActive}
          onClick={() => setActive(FOR_YOU_TAB_ID)}
        >
          {t('forYou.title')}
        </button>
        {categories.map((category) =>
          // Comme sur la borne, « Composer » ouvre la composition au lieu d'une liste
          category.id === COMPOSE_CATEGORY_ID ? (
            <button
              key={category.id}
              type="button"
              className="chip"
              onClick={() => navigate('/m/compose')}
            >
              {category.name}
            </button>
          ) : (
            <button
              key={category.id}
              type="button"
              className="chip"
              aria-pressed={active === category.id}
              onClick={() => setActive(category.id)}
            >
              {category.name}
            </button>
          ),
        )}
      </div>
      <PennePanel onClick={() => navigate('/m/compose')} />
      <AfterAddSuggestion variant="phone" />
      <AffinitySuggestions
        renderProduct={(product) => <ProductRow product={product} />}
        showProduct={!forYouActive}
      />
      <div className="p-list" ref={sectionRef}>
        {products.map((product) => {
          const why = whyById.get(product.id);
          return <ProductRow key={product.id} product={product} note={why ? t(why) : undefined} />;
        })}
      </div>
    </PhoneLayout>
  );
}
