/**
 * Request pipeline: Supabase session → viewer (profile, admin flag, unread count) →
 * locale and theme → route protection → security headers.
 * Authorization is enforced again in the database for every read and write; this layer
 * only decides which pages render.
 */
import { defineMiddleware } from 'astro:middleware';
import { DEFAULT_LOCALE, THEMES, type ThemePref } from '@pajarito/domain';
import { createT, isLocale, negotiateLocale } from '@pajarito/domain/i18n';
import { createRequestClient } from './lib/supabase';
import { takeFlash } from './lib/http';
import { env, isLocal } from './lib/env';
import { canonicalRedirect } from './lib/redirects';
import { securityHeaders } from './lib/security';

const PROTECTED = /^\/(app|admin)(\/|$)/;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const NO_SESSION = /^\/(_astro|_image|@|node_modules)|^\/api\/health$|^\/favicon\.ico$/;

/**
 * CSRF guard for every state-changing request (forms, API). Requires the request to come
 * from our own origin. Session cookies are also SameSite=Lax; this does not rely on that.
 */
function sameOrigin(request: Request, url: URL): boolean {
  const allowed = new Set([url.origin, new URL(env.APP_URL).origin]);
  const origin = request.headers.get('origin');
  if (origin) return allowed.has(origin);
  const site = request.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { request, cookies, url, locals } = ctx;
  if (!isLocal && SAFE_METHODS.has(request.method)) {
    const to = canonicalRedirect(url, env.APP_URL);
    if (to) return new Response(null, { status: 301, headers: { Location: to } });
  }
  if (!SAFE_METHODS.has(request.method) && !sameOrigin(request, url)) {
    return new Response('Forbidden', { status: 403, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } });
  }
  locals.nonce = crypto.randomUUID().replace(/-/g, '');
  locals.supabase = createRequestClient(request, cookies);
  locals.flash = takeFlash(cookies);
  locals.user = null;
  locals.viewer = null;

  const isProtected = PROTECTED.test(url.pathname);
  const wantsSession = !NO_SESSION.test(url.pathname);

  let profileLocale: string | null = null;
  let profileTheme: string | null = null;

  if (wantsSession) {
    const { data } = await locals.supabase.auth.getUser();
    locals.user = data.user ?? null;
    if (locals.user) {
      const uid = locals.user.id;
      const [profile, admin, unread, membership] = await Promise.all([
        locals.supabase.from('professional_profiles').select('display_name, category, status, locale, theme, organization_id').eq('user_id', uid).maybeSingle(),
        locals.supabase.from('platform_admins').select('user_id').eq('user_id', uid).maybeSingle(),
        locals.supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', uid).is('read_at', null),
        locals.supabase.from('organization_memberships').select('role').eq('user_id', uid).eq('is_primary', true).maybeSingle(),
      ]);
      if (profile.data) {
        profileLocale = profile.data.locale;
        profileTheme = profile.data.theme;
        locals.viewer = {
          id: uid,
          email: locals.user.email ?? '',
          displayName: profile.data.display_name,
          category: profile.data.category,
          status: profile.data.status,
          isAdmin: Boolean(admin.data),
          unread: unread.count ?? 0,
          organizationId: profile.data.organization_id,
          orgRole: membership.data?.role ?? null,
        };
      }
    }
  }

  const cookieLocale = cookies.get('pj_locale')?.value;
  locals.locale = isLocale(profileLocale)
    ? profileLocale
    : isLocale(cookieLocale)
      ? cookieLocale
      : (negotiateLocale(request.headers.get('accept-language')) ?? DEFAULT_LOCALE);
  const cookieTheme = cookies.get('pj_theme')?.value;
  const theme = profileTheme ?? cookieTheme;
  // Dark is the default appearance until the user picks another one.
  locals.theme = (THEMES as readonly string[]).includes(theme ?? '') ? (theme as ThemePref) : 'dark';
  locals.t = createT(locals.locale);

  if (isProtected) {
    if (!locals.user) {
      return ctx.redirect(`/login?next=${encodeURIComponent(url.pathname + url.search)}`, 303);
    }
    if (!locals.viewer || locals.viewer.status !== 'active') {
      return ctx.redirect('/suspended', 303);
    }
    if (url.pathname.startsWith('/admin') && !locals.viewer.isAdmin) {
      return new Response(null, { status: 404 });
    }
    // Activity marker (throttled in SQL to once per 10 minutes). The builder only sends when then() runs,
    // and Workers cancels work left after the response unless it is handed to waitUntil.
    const touch = Promise.resolve(locals.supabase.rpc('touch_last_seen')).then(
      () => undefined,
      () => undefined,
    );
    locals.runtime?.ctx.waitUntil(touch);
  }

  const response = await next();
  for (const [k, v] of Object.entries(securityHeaders(locals.nonce, isLocal, import.meta.env.DEV))) response.headers.set(k, v);
  if (isProtected || locals.user) response.headers.set('Cache-Control', 'private, no-store');
  return response;
});
