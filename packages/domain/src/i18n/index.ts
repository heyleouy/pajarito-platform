/**
 * Typed translation dictionaries. `es-UY` is the source; other locales must match its
 * shape exactly (enforced by `satisfies Dict`). Plural forms use Intl.PluralRules
 * categories plus an optional `zero` form.
 */
import es from './es-UY';
import en from './en-US';
import pt from './pt-BR';
import zh from './zh-CN';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '../taxonomy';

type Widen<T> = T extends string ? string : T extends readonly (infer U)[] ? readonly Widen<U>[] : { [K in keyof T]: Widen<T[K]> };
export type Dict = Widen<typeof es>;

export const dictionaries: Record<Locale, Dict> = { 'es-UY': es, 'en-US': en, 'pt-BR': pt, 'zh-CN': zh };

const PLURAL_FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;
type PluralForm = (typeof PLURAL_FORMS)[number];
type Plural = Partial<Record<PluralForm, string>> & { other: string };
/** A plural node has `other` and nothing but plural forms (so `{ ..., other: 'Otro' }` enums are not plurals). */
type IsPlural<N> = N extends Plural ? (Exclude<keyof N, PluralForm> extends never ? true : false) : false;
function isPluralNode(node: unknown): node is Plural {
  return (
    !!node &&
    typeof node === 'object' &&
    !Array.isArray(node) &&
    'other' in node &&
    Object.keys(node).every((k) => (PLURAL_FORMS as readonly string[]).includes(k))
  );
}
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : IsPlural<T[K]> extends true
      ? `${P}${K}`
      : T[K] extends readonly unknown[]
        ? never
        : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];
export type TKey = Leaves<Dict>;

export type Params = Record<string, string | number>;

function lookup(dict: Dict, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), dict);
}

function interpolate(s: string, params?: Params): string {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v);
}

/** Picks the best supported locale from an Accept-Language header. */
export function negotiateLocale(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  for (const part of header.split(',')) {
    const tag = part.split(';')[0]!.trim().toLowerCase();
    const exact = LOCALES.find((l) => l.toLowerCase() === tag);
    if (exact) return exact;
    const lang = tag.split('-')[0];
    const byLang = LOCALES.find((l) => l.toLowerCase().startsWith(`${lang}-`));
    if (byLang) return byLang;
  }
  return DEFAULT_LOCALE;
}

function buildT(locale: Locale) {
  const dict = dictionaries[locale];
  const plural = new Intl.PluralRules(locale);
  /** Resolved nodes by key. Only keys that exist are kept, so the size is bounded by the dictionary. */
  const resolved = new Map<string, unknown>();
  function t(key: TKey, params?: Params): string {
    let node = resolved.get(key);
    if (node === undefined) {
      node = lookup(dict, key) ?? lookup(dictionaries[DEFAULT_LOCALE], key);
      if (node !== undefined) resolved.set(key, node);
    }
    if (typeof node === 'string') return interpolate(node, params);
    if (isPluralNode(node)) {
      const forms = node;
      const count = Number(params?.count ?? 0);
      const form = (count === 0 && forms.zero) || forms[plural.select(count) as keyof Plural] || forms.other;
      return interpolate(form, params);
    }
    return key;
  }
  /** Dynamic keys built from enum values (e.g. `taxonomy.propertyType.${type}`). */
  t.dyn = (key: string, params?: Params) => t(key as TKey, params);
  t.list = (key: string): readonly string[] => {
    const node = lookup(dict, key);
    return Array.isArray(node) ? node : [];
  };
  t.locale = locale;
  return t;
}
export type T = ReturnType<typeof buildT>;

const translators = new Map<Locale, T>();
/** The translator for a locale. It depends on the locale alone, so one instance serves every request. */
export function createT(locale: Locale): T {
  let t = translators.get(locale);
  if (!t) translators.set(locale, (t = buildT(locale)));
  return t;
}
