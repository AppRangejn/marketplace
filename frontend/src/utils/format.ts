import { APP_CONFIG } from '../config/app.config';

const priceFormatter = new Intl.NumberFormat(APP_CONFIG.locale, {
  style: 'currency',
  currency: APP_CONFIG.currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat(APP_CONFIG.locale);

const dateFormatter = new Intl.DateTimeFormat(APP_CONFIG.locale, {
  dateStyle: 'medium',
});
const dateTimeFormatter = new Intl.DateTimeFormat(APP_CONFIG.locale, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const shortDayFormatter = new Intl.DateTimeFormat(APP_CONFIG.locale, {
  day: 'numeric',
  month: 'short',
});

export const formatPrice = (value: number) => priceFormatter.format(value);
export const formatNumber = (value: number) => numberFormatter.format(value);
export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));
export const formatDateTime = (iso: string) =>
  dateTimeFormatter.format(new Date(iso));
export const formatShortDay = (isoDay: string) =>
  shortDayFormatter.format(new Date(`${isoDay}T00:00:00`));

export const shortId = (id: string) => id.slice(0, 8).toUpperCase();

export function pluralize(
  count: number,
  forms: [one: string, few: string, many: string],
): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export const formatItemsCount = (count: number) =>
  `${formatNumber(count)} ${pluralize(count, ['товар', 'товари', 'товарів'])}`;
