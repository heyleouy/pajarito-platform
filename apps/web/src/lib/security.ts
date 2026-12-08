/**
 * Security headers. Scripts: same-origin bundles plus nonce'd inline scripts only.
 * No third-party scripts, analytics or fonts are loaded (fonts are self-hosted via Fontsource).
 */
export function securityHeaders(nonce: string, local: boolean, dev = false): Record<string, string> {
  const csp = [
    "default-src 'self'",
    // Vite's dev server injects inline scripts; production builds use the strict policy.
    dev ? "script-src 'self' 'unsafe-inline'" : `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'" + (local ? ' ws://127.0.0.1:* ws://localhost:*' : ''),
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    ...(local ? {} : { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }),
  };
}
