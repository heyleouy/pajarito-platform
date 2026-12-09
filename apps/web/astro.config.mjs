// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// astro dev only: server code reads process.env (src/lib/env.ts), never import.meta.env,
// so that astro build cannot inline .env values into the Worker bundle.
if (process.argv[2] === 'dev') {
  try {
    process.loadEnvFile(new URL('../../.env', import.meta.url));
  } catch {
    // No .env yet: env.ts reports the missing names.
  }
}

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ platformProxy: { enabled: false }, imageService: 'passthrough', workerEntryPoint: { path: 'src/worker.ts' } }),
  server: { host: '127.0.0.1', port: 4400 },
  // Rejects cross-origin form POSTs (CSRF) for every on-demand route.
  // CSRF is enforced by our own same-origin guard in src/middleware.ts (identical in dev and prod,
  // keyed on APP_URL). Astro's checkOrigin only runs in production builds and depends on host
  // trust settings (security.allowedDomains), which made it reject legitimate requests. See docs/DECISIONS.md.
  security: { checkOrigin: false },
  build: { inlineStylesheets: 'never' },
  // compressHTML drops the space between an expression and a tag ({label} <span>(opcional)</span>
  // rendered as "Label(opcional)"); keep the source whitespace instead.
  compressHTML: false,
  devToolbar: { enabled: false },
  vite: {
    // Keep every script external so the CSP needs no 'unsafe-inline'.
    build: { assetsInlineLimit: 0 },
    ssr: { noExternal: ['@pajarito/domain', '@pajarito/design-system'] },
    server: { fs: { allow: ['../..', '../../../pajarito-design-system'] } },
  },
});
