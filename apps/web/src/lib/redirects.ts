/** Redirect targets. No imports, so unit tests can load it without a server environment. */

const BASE = 'https://next.invalid';

/** Same-site relative paths only. Returns a normalized path that is safe to put in a Location header. */
export function safeNext(value: FormDataEntryValue | string | null | undefined, fallback = '/app'): string {
  const v = typeof value === 'string' ? value : '';
  // eslint-disable-next-line no-control-regex -- control characters are exactly what this rejects
  if (!v.startsWith('/') || /[\u0000-\u001f\u007f\\]/.test(v)) return fallback;
  let u: URL;
  try {
    u = new URL(v, BASE);
  } catch {
    return fallback;
  }
  const out = u.pathname + u.search + u.hash;
  return u.origin === BASE && !out.startsWith('//') ? out : fallback;
}

/** URL on the canonical host for a request that arrived on another host, or null when the host already matches. */
export function canonicalRedirect(url: URL, appUrl: string): string | null {
  const canonical = new URL(appUrl);
  if (url.host === canonical.host) return null;
  const target = new URL(url.href);
  target.protocol = canonical.protocol;
  target.hostname = canonical.hostname;
  target.port = canonical.port;
  return target.href;
}
