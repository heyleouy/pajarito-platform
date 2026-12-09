/** Recovery links: verifies the one-time token hash from the email. Needs no cookie, so it works on any device. */
import type { APIRoute } from 'astro';
import { setFlash } from '../../lib/http';

export const GET: APIRoute = async ({ url, locals, cookies, redirect }) => {
  const tokenHash = url.searchParams.get('token_hash') ?? '';
  if (url.searchParams.get('type') === 'recovery' && /^[\w-]{16,200}$/.test(tokenHash)) {
    const { error } = await locals.supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash });
    if (!error) return redirect('/reset-password', 303);
  }
  setFlash(cookies, { type: 'error', key: 'auth.sessionExpired' });
  return redirect('/login', 303);
};
