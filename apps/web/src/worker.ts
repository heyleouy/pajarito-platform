/**
 * Worker entry point: the adapter's default entry, plus loading every page module and the
 * middleware when the isolate starts instead of when the first request needs them.
 *
 * Astro imports each page lazily. On Workers that put the evaluation of the page, the layout, the
 * Supabase client and the i18n dictionaries inside the first request, where it counts against the
 * CPU limit per request. Isolate startup has its own, separate limit (docs/PERFORMANCE.md).
 */
import type { SSRManifest } from 'astro';
import { createExports as createDefaultExports } from '@astrojs/cloudflare/entrypoints/server.js';

export function createExports(manifest: SSRManifest) {
  // A module that fails to load here fails again, with its real error, when a request imports it.
  void Promise.allSettled([manifest.middleware?.(), ...[...(manifest.pageMap?.values() ?? [])].map((load) => load())]);
  return createDefaultExports(manifest);
}
