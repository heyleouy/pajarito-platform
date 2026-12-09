/** Workers-only module. Imported dynamically in lib/env.ts; absent on Node. */
declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}
