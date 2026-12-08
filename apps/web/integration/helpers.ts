import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Loads the git-ignored root .env produced by scripts/env-local.sh. */
function loadEnv() {
  const path = resolve(import.meta.dirname, '../../../.env');
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) out[m[1]!] = m[2]!.replace(/^"|"$/g, '');
  }
  return out;
}
export const env = { ...loadEnv(), ...process.env } as Record<string, string>;
if (!/127\.0\.0\.1|localhost/.test(env.SUPABASE_URL ?? '')) throw new Error('Integration tests only run against a local Supabase');

export const PASSWORD = 'Pajarito-Demo-2026';
export const EMAILS = {
  a: 'martina@rambla-sur.test',
  b: 'diego@costa-este.test',
  c: 'sofia@bruma.test',
  admin: 'admin@pajarito.test',
  /** Carrasco Living: org admin and an agent of the same organization. */
  orgAdmin: 'camila@carrasco-living.test',
  agent: 'ana@carrasco-living.test',
} as const;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const anon = () => createClient(env.SUPABASE_URL!, env.SUPABASE_ANON_KEY!, opts);
export const service = () => createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, opts);

export async function as(user: keyof typeof EMAILS): Promise<SupabaseClient> {
  const c = anon();
  const { error } = await c.auth.signInWithPassword({ email: EMAILS[user], password: PASSWORD });
  if (error) throw error;
  return c;
}

/** Runs SQL as the database owner (local only) and returns rows as tab-separated lines. */
export function sql(query: string): string[] {
  const url = env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:55422/postgres';
  const out = execFileSync('psql', [url, '-AtX', '-F', '\t', '-c', query], { encoding: 'utf8' });
  return out.trim() ? out.trim().split('\n') : [];
}

export async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`unexpected error: ${error.message}`);
  return data;
}
export async function failsWith(p: PromiseLike<{ error: { message: string } | null }>, code: string | RegExp) {
  const { error } = await p;
  if (!error) throw new Error(`expected error ${code}, got success`);
  if (typeof code === 'string' ? error.message !== code : !code.test(error.message)) throw new Error(`expected ${code}, got ${error.message}`);
}

export const uuid = () => crypto.randomUUID();

export async function newDemand(c: SupabaseClient, overrides: Record<string, unknown> = {}) {
  return ok(
    c.rpc('create_demand', {
      p_property_type: 'apartment',
      p_city: 'Montevideo',
      p_neighborhood: 'Malvín',
      p_budget_max: 250000,
      p_currency: 'USD',
      p_bedrooms_min: 2,
      p_purpose: 'residence',
      p_requirements: 'Prueba de integración.',
      p_publish: true,
      p_idempotency_key: uuid(),
      ...overrides,
    }),
  ) as Promise<string>;
}
