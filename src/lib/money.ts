import { brand } from '@/config/brand';

const formatter = new Intl.NumberFormat(brand.currency.locale, {
  style: 'currency',
  currency: brand.currency.code,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Format an integer amount in kobo (minor units) for display. */
export function formatMoney(minorUnits: number | null | undefined): string {
  if (typeof minorUnits !== 'number' || Number.isNaN(minorUnits)) return '—';
  return formatter.format(minorUnits / brand.currency.minorUnits);
}

/** Format a plain naira amount (already major units). */
export function formatNaira(amount: number): string {
  return formatter.format(amount);
}

/** Convert a naira value typed by a human into integer kobo. */
export function nairaToKobo(naira: number): number {
  return Math.round(naira * brand.currency.minorUnits);
}

/** Convert integer kobo into a naira number (for admin form inputs). */
export function koboToNaira(kobo: number | null | undefined): number {
  if (!kobo) return 0;
  return kobo / brand.currency.minorUnits;
}

export function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}
