import type { APIRoute } from 'astro';
import { setFlash } from '../lib/http';

export const POST: APIRoute = async ({ locals, cookies, redirect }) => {
  await locals.supabase.auth.signOut({ scope: 'local' });
  setFlash(cookies, { type: 'info', key: 'auth.loggedOut' });
  return redirect('/login', 303);
};

export const GET: APIRoute = ({ redirect }) => redirect('/app', 303);
