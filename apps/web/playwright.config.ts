import { defineConfig, devices } from '@playwright/test';

/**
 * E2E against the local stack (Supabase on 554xx + web on 4400). The database is reset
 * and re-seeded in global setup unless E2E_SKIP_RESET=1.
 * Screenshots (visual QA matrix) run only with SCREENSHOTS=1: `pnpm test:screenshots`.
 */
const BASE_URL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4400';
const screenshots = process.env.SCREENSHOTS === '1';

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: screenshots ? 30 * 60_000 : 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: BASE_URL,
    locale: 'es-UY',
    timezoneId: 'America/Montevideo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
      dependencies: ['setup'],
      testIgnore: screenshots ? [] : [/screenshots\.spec\.ts/],
      testMatch: screenshots ? /screenshots\.spec\.ts/ : /.*\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: true,
    timeout: 180_000,
    env: { HOST: '127.0.0.1', PORT: '4400' },
  },
});
