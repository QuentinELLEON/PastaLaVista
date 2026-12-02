import type { Locale } from '@pastalavista/shared';

const CENTS_PER_EURO = 100;

export function formatPrice(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(
    cents / CENTS_PER_EURO,
  );
}

/** Supplément affiché avec son signe : « +1,50 € ». Chaîne vide si le supplément est nul. */
export function formatSurcharge(cents: number, locale: Locale): string {
  return cents === 0 ? '' : `+${formatPrice(cents, locale)}`;
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** Choisit entre le libellé au singulier et le libellé courant, selon les règles de la langue. */
export function countKey<One extends string, Other extends string>(
  count: number,
  locale: Locale,
  keys: { one: One; other: Other },
): One | Other {
  return new Intl.PluralRules(locale).select(count) === 'one' ? keys.one : keys.other;
}

export function formatDate(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleDateString(locale, { dateStyle: 'long' });
}

export function formatTime(iso: string, locale: Locale): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}
