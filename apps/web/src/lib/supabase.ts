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

type CookieStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

/**
 * Every Supabase call reads the session from storage, and @supabase/ssr answers each read by
 * parsing the Cookie header and decoding the base64url session again, in JavaScript. A page makes
 * about eight calls. The request's cookies do not change, so one read per key is enough; a write
 * drops the remembered value. The memo lives in the per-request client, never across requests.
 */
function readSessionOnce(storage: CookieStorage): CookieStorage {
  const read = new Map<string, Promise<string | null>>();
  return {
    ...storage,
    getItem(key) {
      let value = read.get(key);
      if (!value) read.set(key, (value = storage.getItem(key)));
      return value;
    },
    setItem(key, value) {
      read.delete(key);
      return storage.setItem(key, value);
    },
    removeItem(key) {
      read.delete(key);
      return storage.removeItem(key);
    },
  };
}

export function createRequestClient(request: Request, cookies: AstroCookies) {
  let requestCookies: { name: string; value: string }[] | undefined;
  const client = createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return (requestCookies ??= parseCookieHeader(request.headers.get('Cookie') ?? '').map((c) => ({ name: c.name, value: c.value ?? '' })));
      },
      setAll(list) {
        for (const { name, value, options } of list) {
          cookies.set(name, value, { ...options, path: '/', httpOnly: true, sameSite: 'lax', secure: !isLocal });
        }
      },
    },
    auth: { flowType: 'pkce' },
  });
  // @supabase/ssr installs its own storage and offers no hook around it. If a future version moves
  // the field, the client still works, only slower; scripts/bench-cpu.mjs shows the difference.
  const auth = client.auth as unknown as { storage?: CookieStorage };
  if (typeof auth.storage?.getItem === 'function') auth.storage = readSessionOnce(auth.storage);
  return client;
}

export function createServiceClient() {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
