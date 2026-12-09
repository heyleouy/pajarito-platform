import { defineConfig } from 'vitest/config';

/** Pure unit tests (no Supabase needed). Integration tests have their own config. */
export default defineConfig({ test: { include: ['src/**/*.test.ts'] } });
