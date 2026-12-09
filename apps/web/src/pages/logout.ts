import type { APIRoute } from 'astro';
import { readForm, setFlash } from '../lib/http';
import { safeNext } from '../lib/redirects';

export const POST: APIRoute = async ({ request, locals, cookies, redirect }) => {
  const next = safeNext((await readForm(request)).get('next'), '/login');
  await locals.supabase.auth.signOut({ scope: 'local' });
  if (next === '/login') setFlash(cookies, { type: 'info', key: 'auth.loggedOut' });
  return redirect(next, 303);
};

export const GET: APIRoute = ({ redirect }) => redirect('/app', 303);
