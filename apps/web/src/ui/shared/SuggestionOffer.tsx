import type { ProductDto } from '@pastalavista/shared';
import { formatSurcharge } from '../../shared/format';
import { useSession } from '../../state/SessionProvider';
import type { Suggestion } from '../../suggestion/types';
import { useCartActions } from '../hooks/useCartActions';
import { Button } from './Button';
import { NutritionBadge } from './NutritionBadge';
import './suggestions.css';

const TITLE_BY_REASON = {
  'additional-protein': 'pay.needTitle',
  'complementary-drink': 'pay.drinkTitle',
  'complementary-dessert': 'suggest.dessertTitle',
  'usual-addon': 'suggest.usualTitle',
  'drink-for-each': 'suggest.drinkEachTitle',
  'matching-topping': 'suggest.toppingTitle',
} as const;

/** Explication d'une tuile « Pour vous » : elle décrit le plat, jamais le client (D4). */
const WHY_BY_REASON = {
  popular: 'suggest.why.popular',
  discovery: 'suggest.why.discovery',
  affinity: 'suggest.why.sameSpirit',
  tendency: 'suggest.why.sameSpirit',
  reorder: 'suggest.why.reorder',
  'protein-rich': 'suggest.why.proteinRich',
  signature: 'suggest.why.signature',
  variety: 'suggest.why.variety',
} as const satisfies Partial<Record<Suggestion['reason'], string>>;

export function suggestionWhyKey(suggestion: Suggestion) {
  return suggestion.reason in WHY_BY_REASON
    ? WHY_BY_REASON[suggestion.reason as keyof typeof WHY_BY_REASON]
    : null;
}

type StepSuggestion = Suggestion & { reason: keyof typeof TITLE_BY_REASON };

export function isStepSuggestion(suggestion: Suggestion | undefined): suggestion is StepSuggestion {
  return suggestion !== undefined && suggestion.reason in TITLE_BY_REASON;
}

interface Props {
  suggestion: StepSuggestion;
  variant: 'kiosk' | 'phone';
  /** Phrase d'introduction (le plat qui vient d'être ajouté), sans jamais nommer un profil. */
  lead?: string;
  onPicked?: () => void;
}

/**
 * Suggestion intégrée au flux, jamais bloquante : un appui pour ajouter, un appui de même
 * taille pour refuser ; un refus vaut pour toute la session.
 */
export function SuggestionOffer({ suggestion, variant, lead, onPicked }: Props) {
  const { state, dispatch, t } = useSession();
  const { addProduct } = useCartActions();
  const title = t(TITLE_BY_REASON[suggestion.reason]);

  function pick(product: ProductDto) {
    if (suggestion.kind === 'topping') {
      dispatch({ type: 'addOption', lineId: suggestion.targetLineId, productId: product.id });
      onPicked?.();
    } else addProduct(product, onPicked);
  }
  const decline = () => dispatch({ type: 'declineSuggestion', kind: suggestion.kind });

  if (variant === 'phone') {
    return (
      <section className="p-card suggestion-offer" aria-label={title}>
        {lead ? <p className="p-sub">{lead}</p> : null}
        <h2 style={{ fontSize: 'var(--text-18)' }}>{title}</h2>
        {suggestion.products.map((product) => (
          <Button key={product.id} block onClick={() => pick(product)}>
            <span>{product.name}</span>
            <small>{formatSurcharge(product.priceCents, state.language)}</small>
            <NutritionBadge kcal={product.kcal} proteinG={product.proteinG} />
          </Button>
        ))}
        <Button block onClick={decline}>
          {t('suggest.decline')}
        </Button>
      </section>
    );
  }

  return (
    <section aria-label={title} className="k-stack suggestion-offer">
      {lead ? <p className="k-subtitle">{lead}</p> : null}
      <h2 className="k-title" style={{ fontSize: 'var(--text-30)' }}>
        {title}
      </h2>
      <div className="k-grid suggestion-offer__grid">
        {suggestion.products.map((product) => (
          <button key={product.id} type="button" className="k-mini" onClick={() => pick(product)}>
            {product.name}
            <small>{formatSurcharge(product.priceCents, state.language)}</small>
            <NutritionBadge kcal={product.kcal} proteinG={product.proteinG} />
          </button>
        ))}
        <button type="button" className="k-mini" onClick={decline}>
          {t('suggest.decline')}
        </button>
      </div>
    </section>
  );
}
