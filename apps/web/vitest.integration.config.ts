import { defineConfig } from 'vitest/config';

/** Integration tests against the LOCAL Supabase stack (pnpm db:start && pnpm db:reset:test first). */
export default defineConfig({
  test: {
    include: ['integration/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    env: process.env as Record<string, string>,
  },
});
