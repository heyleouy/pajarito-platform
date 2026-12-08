/**
 * Supabase clients. Server-only module: never import from client-side code.
 * - `createRequestClient`: per-request client acting as the signed-in user. RLS and
 *   SECURITY DEFINER functions see auth.uid() from the session cookie.
 * - `createServiceClient`: service role. Used only to create auth users when an
 *   invitation is redeemed. The key is read from the server environment and is never
 *   sent to the browser.
 */
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';
import { env, isLocal } from './env';

export function createRequestClient(request: Request, cookies: AstroCookies) {
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '').map((c) => ({ name: c.name, value: c.value ?? '' }));
      },
      setAll(list) {
        for (const { name, value, options } of list) {
          cookies.set(name, value, { ...options, path: '/', httpOnly: true, sameSite: 'lax', secure: !isLocal });
        }
      },
    },
    auth: { flowType: 'pkce' },
  });
}

export function createServiceClient() {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
