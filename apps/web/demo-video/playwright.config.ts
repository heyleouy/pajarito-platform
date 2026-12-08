import { defineConfig } from '@playwright/test';

/** Records the product tour video. Run through `bash demo-video/make.sh`, not directly. */
export default defineConfig({
  testDir: '.',
  testMatch: /tour\.spec\.ts/,
  outputDir: './out/playwright',
  workers: 1,
  timeout: 15 * 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4400',
    locale: 'es-UY',
    timezoneId: 'America/Montevideo',
    colorScheme: 'dark',
  },
});
