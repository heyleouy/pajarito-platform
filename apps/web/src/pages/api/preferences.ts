/** Saves theme and/or locale: in the profile when signed in, and always in a cookie (for public pages). */
import type { APIRoute } from 'astro';
import { THEMES, type ThemePref, type Locale } from '@pajarito/domain';
import { isLocale } from '@pajarito/domain/i18n';
import { readForm } from '../../lib/http';
import { safeNext } from '../../lib/redirects';
import { isLocal } from '../../lib/env';

export const POST: APIRoute = async ({ request, cookies, locals, redirect }) => {
  const form = await readForm(request);
  const themeRaw = String(form.get('theme') ?? '');
  const localeRaw = String(form.get('locale') ?? '');
  const theme = (THEMES as readonly string[]).includes(themeRaw) ? (themeRaw as ThemePref) : null;
  const locale: Locale | null = isLocale(localeRaw) ? localeRaw : null;
  const opts = { path: '/', sameSite: 'lax' as const, secure: !isLocal, httpOnly: true, maxAge: 60 * 60 * 24 * 365 };
  if (theme) cookies.set('pj_theme', theme, opts);
  if (locale) cookies.set('pj_locale', locale, opts);
  if (locals.viewer && (theme || locale)) {
    await locals.supabase.rpc('update_preferences', { p_locale: locale ?? locals.locale, p_theme: theme ?? locals.theme });
  }
  return redirect(safeNext(form.get('next'), '/'), 303);
};
