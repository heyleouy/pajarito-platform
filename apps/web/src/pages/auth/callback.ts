/** PKCE callback for password recovery links. Exchanges the one-time code for a session. */
import type { APIRoute } from 'astro';
import { setFlash } from '../../lib/http';
import { safeNext } from '../../lib/redirects';

export const GET: APIRoute = async ({ url, locals, cookies, redirect }) => {
  const code = url.searchParams.get('code');
  const next = safeNext(url.searchParams.get('next'), '/app');
  if (code) {
    const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirect(next, 303);
  }
  setFlash(cookies, { type: 'error', key: 'auth.sessionExpired' });
  return redirect('/login', 303);
};
