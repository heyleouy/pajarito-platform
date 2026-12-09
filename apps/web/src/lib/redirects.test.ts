import { describe, expect, it } from 'vitest';
import { canonicalRedirect, safeNext } from './redirects';

describe('safeNext', () => {
  it.each([
    '/\t/evil.example',
    '/\n/x',
    '/\r/x',
    '//evil.example',
    '/\\evil.example',
    '/.//evil.example',
    '/..//evil.example',
    '/a/..//evil.example',
    'https://evil.example',
    '',
    null,
  ])('rejects %j', (value) => {
    expect(safeNext(value, '/fallback')).toBe('/fallback');
  });

  it.each(['/app/proposals/1?x=1#a', '/invite?token=abc_DEF-1'])('keeps %s', (value) => {
    expect(safeNext(value)).toBe(value);
  });

  it('percent-encodes non-ASCII paths', () => {
    expect(safeNext('/app/ñ')).toBe('/app/%C3%B1');
  });
});

describe('canonicalRedirect', () => {
  const app = 'https://pajarito.uy';

  it('returns null on the canonical host', () => {
    expect(canonicalRedirect(new URL('https://pajarito.uy/login'), app)).toBeNull();
  });

  it('moves www to the apex and keeps path and query', () => {
    expect(canonicalRedirect(new URL('https://www.pajarito.uy/login?next=%2Fapp'), app)).toBe('https://pajarito.uy/login?next=%2Fapp');
  });

  it('stays on the canonical host for a protocol-relative-looking path', () => {
    const to = canonicalRedirect(new URL('https://www.pajarito.uy//evil.example/x'), app);
    expect(new URL(to ?? '').host).toBe('pajarito.uy');
  });
});
