/** Server environment, validated once at startup. */
import { z } from 'zod';

const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  APP_URL: z.url().default('http://127.0.0.1:4400'),
  MAIL_UI_URL: z.string().optional(),
  /** Outgoing mail. Resend in pilot/production; locally, without a key, mail goes to Mailpit (MAIL_UI_URL). */
  RESEND_API_KEY: z.string().min(10).optional(),
  MAIL_FROM: z.string().default('pajarito <no-reply@pajarito.local>'),
  /** Set to 1 only behind a reverse proxy that appends the client address to X-Forwarded-For. */
  TRUST_PROXY: z.enum(['0', '1']).default('0'),
  PAJARITO_ENV: z.enum(['local', 'pilot', 'production']).default('local'),
});

/**
 * Workers: vars and secrets come from the Cloudflare env binding. Node (tests, dev): the module
 * does not exist, so the process environment is the only source. This module must never read
 * import.meta.env: astro build would inline the local .env values into the Worker bundle.
 */
const cloudflareEnv: Record<string, unknown> = await import('cloudflare:workers').then(
  (m) => m.env as Record<string, unknown>,
  () => ({}),
);
const source: Record<string, unknown> = { ...(typeof process !== 'undefined' ? process.env : {}), ...cloudflareEnv };
const parsed = schema.safeParse(source);
if (!parsed.success) {
  // Names only; values are never logged.
  throw new Error(`Invalid server environment: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`);
}
// The local default would send every redirect and invitation link to 127.0.0.1 in a deployment.
if (parsed.data.PAJARITO_ENV !== 'local' && !source.APP_URL) throw new Error('Invalid server environment: APP_URL');
export const env = parsed.data;
export const isLocal = env.PAJARITO_ENV === 'local';
