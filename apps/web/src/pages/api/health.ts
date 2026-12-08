/** Liveness + database reachability. Exposes no configuration or version details. */
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ locals }) => {
  const { error } = await locals.supabase.rpc('invitation_preview', { p_token: 'health-check-probe' });
  const ok = !error;
  return new Response(JSON.stringify({ status: ok ? 'ok' : 'degraded' }), {
    status: ok ? 200 : 503,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
};
