import type { Locale } from '@pastalavista/shared';
import type { Translate } from '../../i18n';
import { countKey } from '../../shared/format';

/** « 1 article », « 2 articles » : jamais « article(s) » à l'écran. */
export const itemCountLabel = (count: number, locale: Locale, t: Translate) =>
  t(countKey(count, locale, { one: 'cart.countOne', other: 'cart.count' }), { count });

export const orderCountLabel = (count: number, locale: Locale, t: Translate) =>
  t(countKey(count, locale, { one: 'favorites.orderCountOne', other: 'favorites.orderCount' }), {
    count,
  });
