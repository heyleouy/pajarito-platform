/**
 * Discovery filters: parse URL query parameters (untrusted) into a normalized filter
 * object, serialize it back to a canonical query string, and map it to search_demands().
 * The URL is the single source of filter state, so every search is linkable and works
 * without JavaScript.
 */
import { z } from 'zod';
import { BEDROOM_CHOICES, CURRENCIES, DEMAND_PURPOSES, DEVELOPMENT_STAGES, PROPERTY_TYPES } from './taxonomy';

export const PERIODS = ['any', '24h', '48h', '7d', '30d', 'custom'] as const;
export type Period = (typeof PERIODS)[number];
export const SCOPES = ['active', 'historical', 'all'] as const;
export type Scope = (typeof SCOPES)[number];
export const SORTS = ['recent', 'oldest', 'budget_desc', 'budget_asc', 'relevance'] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 12;

/** Lowercases, strips accents and collapses whitespace. Mirrors app.norm() for display-side matching. */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const list = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(
    (v) => {
      const arr = Array.isArray(v) ? v : v ? [v] : [];
      return [...new Set(arr.flatMap((x) => String(x).split(',')).filter((x) => (values as readonly string[]).includes(x)))];
    },
    z.array(z.enum(values)),
  );

const optMoney = z.preprocess((v) => {
  const digits = String(v ?? '').replace(/[^0-9]/g, '');
  return digits === '' ? null : Number(digits);
}, z.number().int().nonnegative().max(999_999_999).nullable());

const isoDate = z.preprocess((v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null), z.string().nullable());

export const searchFilters = z.object({
  q: z.preprocess(
    (v) =>
      String(v ?? '')
        .trim()
        .slice(0, 120),
    z.string(),
  ),
  hood: z.preprocess((v) => {
    const arr = Array.isArray(v) ? v : v ? [v] : [];
    return [...new Set(arr.map((x) => String(x).trim()).filter((x) => x.length >= 2 && x.length <= 80))].slice(0, 10);
  }, z.array(z.string())),
  type: list(PROPERTY_TYPES),
  purpose: list(DEMAND_PURPOSES),
  stage: list(DEVELOPMENT_STAGES),
  min: optMoney,
  max: optMoney,
  currency: z.preprocess((v) => ((CURRENCIES as readonly string[]).includes(String(v)) ? v : 'USD'), z.enum(CURRENCIES)),
  beds: z.preprocess((v) => {
    const n = Number(v);
    return (BEDROOM_CHOICES as readonly number[]).includes(n) ? n : null;
  }, z.number().nullable()),
  period: z.preprocess((v) => ((PERIODS as readonly string[]).includes(String(v)) ? v : 'any'), z.enum(PERIODS)),
  from: isoDate,
  to: isoDate,
  scope: z.preprocess((v) => ((SCOPES as readonly string[]).includes(String(v)) ? v : 'active'), z.enum(SCOPES)),
  sort: z.preprocess((v) => ((SORTS as readonly string[]).includes(String(v)) ? v : 'recent'), z.enum(SORTS)),
  page: z.preprocess((v) => Math.min(Math.max(Math.trunc(Number(v)) || 1, 1), 500), z.number()),
});
export type SearchFilters = z.infer<typeof searchFilters>;

export function parseSearchParams(params: URLSearchParams): SearchFilters {
  const raw: Record<string, unknown> = {};
  for (const key of ['hood', 'type', 'purpose', 'stage']) raw[key] = params.getAll(key);
  for (const key of ['q', 'min', 'max', 'currency', 'beds', 'period', 'from', 'to', 'scope', 'sort', 'page']) raw[key] = params.get(key) ?? undefined;
  const f = searchFilters.parse(raw);
  // A min above max is a user typo; swap rather than return nothing.
  if (f.min !== null && f.max !== null && f.min > f.max) [f.min, f.max] = [f.max, f.min];
  if (f.period !== 'custom') {
    f.from = null;
    f.to = null;
  }
  if (f.sort === 'relevance' && !f.q) f.sort = 'recent';
  return f;
}

/** Converts a period or custom range into [from, to) instants. `to` is exclusive; custom `to` includes that whole day. */
/** Custom date ranges are calendar days in Uruguay (UTC−03:00 all year; no DST since 2015), not the server's zone. */
const MARKET_UTC_OFFSET = '-03:00';

export function periodRange(f: Pick<SearchFilters, 'period' | 'from' | 'to'>, now: Date = new Date()): { from: Date | null; to: Date | null } {
  const hours: Partial<Record<Period, number>> = { '24h': 24, '48h': 48, '7d': 24 * 7, '30d': 24 * 30 };
  const h = hours[f.period];
  if (h) return { from: new Date(now.getTime() - h * 3_600_000), to: null };
  if (f.period === 'custom') {
    const from = f.from ? new Date(`${f.from}T00:00:00${MARKET_UTC_OFFSET}`) : null;
    const to = f.to ? new Date(new Date(`${f.to}T00:00:00${MARKET_UTC_OFFSET}`).getTime() + 86_400_000) : null;
    return { from, to };
  }
  return { from: null, to: null };
}

export function toSearchRpcArgs(f: SearchFilters, now: Date = new Date()) {
  const { from, to } = periodRange(f, now);
  return {
    p_query: f.q || null,
    p_neighborhoods: f.hood.length ? f.hood : null,
    p_property_types: f.type.length ? f.type : null,
    p_budget_min: f.min,
    p_budget_max: f.max,
    p_currency: f.min !== null || f.max !== null ? f.currency : null,
    p_bedrooms: f.beds,
    p_purposes: f.purpose.length ? f.purpose : null,
    p_stages: f.stage.length ? f.stage : null,
    p_published_from: from?.toISOString() ?? null,
    p_published_to: to?.toISOString() ?? null,
    p_scope: f.scope,
    p_sort: f.sort,
    p_limit: PAGE_SIZE,
    p_offset: (f.page - 1) * PAGE_SIZE,
  };
}

/** Canonical query string; omits defaults. `overrides` lets links toggle one filter. */
export function toQueryString(f: SearchFilters, overrides: Partial<SearchFilters> = {}): string {
  const m = { ...f, ...overrides };
  const p = new URLSearchParams();
  if (m.q) p.set('q', m.q);
  for (const h of m.hood) p.append('hood', h);
  for (const t of m.type) p.append('type', t);
  for (const t of m.purpose) p.append('purpose', t);
  for (const t of m.stage) p.append('stage', t);
  if (m.min !== null) p.set('min', String(m.min));
  if (m.max !== null) p.set('max', String(m.max));
  if ((m.min !== null || m.max !== null) && m.currency !== 'USD') p.set('currency', m.currency);
  if (m.beds !== null) p.set('beds', String(m.beds));
  if (m.period !== 'any') p.set('period', m.period);
  if (m.period === 'custom' && m.from) p.set('from', m.from);
  if (m.period === 'custom' && m.to) p.set('to', m.to);
  if (m.scope !== 'active') p.set('scope', m.scope);
  if (m.sort !== 'recent') p.set('sort', m.sort);
  if (m.page > 1) p.set('page', String(m.page));
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Number of non-default filters, for the mobile "Filters (n)" button. */
export function activeFilterCount(f: SearchFilters): number {
  return (
    f.hood.length +
    f.type.length +
    f.purpose.length +
    f.stage.length +
    (f.min !== null || f.max !== null ? 1 : 0) +
    (f.beds !== null ? 1 : 0) +
    (f.period !== 'any' ? 1 : 0) +
    (f.scope !== 'active' ? 1 : 0)
  );
}

/**
 * Reference implementation of the budget and bedroom rules used by search_demands(),
 * for unit tests and client-side previews. A demand matches a budget filter when its
 * range [min ?? max, max] overlaps the filter range.
 */
export function matchesBudget(d: { budget_min: number | null; budget_max: number }, min: number | null, max: number | null): boolean {
  const lo = d.budget_min ?? d.budget_max;
  return (min === null || d.budget_max >= min) && (max === null || lo <= max);
}

export function matchesBedrooms(demandBeds: number | null, filter: number | null): boolean {
  if (filter === null) return true;
  if (demandBeds === null) return false;
  return filter >= 4 ? demandBeds >= 4 : demandBeds === filter;
}
