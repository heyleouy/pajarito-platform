/** Request helpers: flash messages (post/redirect/get), form parsing, safe redirects, throttling. */
import type { AstroCookies } from 'astro';
import { toErrorCode, type ErrorCode } from '@pajarito/domain';
import type { Flash } from '../env';
import { env, isLocal } from './env';

const FLASH = 'pj_flash';

export function setFlash(cookies: AstroCookies, flash: Flash) {
  cookies.set(FLASH, JSON.stringify(flash), { path: '/', httpOnly: true, sameSite: 'lax', secure: !isLocal, maxAge: 60 });
}

export function takeFlash(cookies: AstroCookies): Flash | null {
  const raw = cookies.get(FLASH)?.value;
  if (!raw) return null;
  cookies.delete(FLASH, { path: '/' });
  try {
    const f = JSON.parse(raw) as Flash;
    return typeof f.key === 'string' && /^[\w.]+$/.test(f.key) ? f : null;
  } catch {
    return null;
  }
}

export function flashError(cookies: AstroCookies, err: unknown): ErrorCode {
  const code = toErrorCode(err);
  setFlash(cookies, { type: 'error', key: `errors.codes.${code}` });
  return code;
}

/** Only same-site relative paths. Blocks protocol-relative and absolute URLs. */
export function safeNext(value: FormDataEntryValue | string | null | undefined, fallback = '/app'): string {
  const v = typeof value === 'string' ? value : '';
  return v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') ? v : fallback;
}

export async function readForm(request: Request): Promise<FormData> {
  const type = request.headers.get('content-type') ?? '';
  if (!type.includes('application/x-www-form-urlencoded') && !type.includes('multipart/form-data')) return new FormData();
  return request.formData();
}

export function formObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === 'string' && !(k in out)) out[k] = v;
  return out;
}

/**
 * In-memory fixed-window throttle for unauthenticated endpoints (login, password reset,
 * invitation redemption). Per-process only; a multi-instance deployment needs a shared
 * store (docs/DEPLOYMENT.md). Authenticated writes are rate-limited in the database.
 */
const buckets = new Map<string, { count: number; reset: number }>();
export function throttle(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

/** Client address for throttling. X-Forwarded-For is client-controlled except for the entry the trusted proxy appends (the last one). */
export function clientIp(request: Request, fallback: string): string {
  if (env.TRUST_PROXY !== '1') return fallback;
  return request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || fallback;
}
