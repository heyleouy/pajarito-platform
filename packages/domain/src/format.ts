import type { Locale } from './taxonomy';

/** Money with tabular-friendly formatting: "USD 300.000" (es-UY), "USD 300,000" (en-US). */
export function formatMoney(amount: number | string | null | undefined, currency: string, locale: Locale): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const n = typeof amount === 'string' ? Number(amount) : amount;
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
  return `${currency} ${num}`;
}

export function formatBudget(min: number | string | null, max: number | string, currency: string, locale: Locale, upTo: string): string {
  if (min === null || min === undefined || Number(min) === Number(max)) return formatMoney(max, currency, locale);
  if (Number(min) <= 0) return `${upTo} ${formatMoney(max, currency, locale)}`;
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return `${currency} ${nf.format(Number(min))} – ${nf.format(Number(max))}`;
}

/** Compact budget for dense lists: "USD 300k", "USD 1,2M". */
export function formatMoneyCompact(amount: number | string, currency: string, locale: Locale): string {
  return `${currency} ${new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(Number(amount))}`;
}

export function formatDate(value: string | Date | null | undefined, locale: Locale, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat(locale, { timeZone: 'America/Montevideo', ...opts }).format(new Date(value));
}

export function formatDateTime(value: string | Date | null | undefined, locale: Locale): string {
  return formatDate(value, locale, { dateStyle: 'medium', timeStyle: 'short' });
}

/** "hace 3 horas", "3 hours ago", "há 3 horas", "3小时前". */
export function formatRelative(value: string | Date, locale: Locale, now: Date = new Date(), style: Intl.RelativeTimeFormatStyle = 'long'): string {
  const diff = (new Date(value).getTime() - now.getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return formatDate(value, locale);
}

export type DayGroup = 'today' | 'yesterday' | 'week' | 'earlier';

const montevideoDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Montevideo' }).format(d);

/** Calendar-day bucket (America/Montevideo) used to group dense lists: today, yesterday, the last 7 days, earlier. */
export function dayGroup(value: string | Date, now: Date = new Date()): DayGroup {
  const days = Math.round((Date.parse(montevideoDay(now)) - Date.parse(montevideoDay(new Date(value)))) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 7 ? 'week' : 'earlier';
}

export function demandRef(ref: number): string {
  return `REQ-${ref}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** wa.me link for a stored WhatsApp number. Only rendered after a match. */
export function whatsappLink(number: string): string {
  return `https://wa.me/${number.replace(/[^0-9]/g, '')}`;
}
