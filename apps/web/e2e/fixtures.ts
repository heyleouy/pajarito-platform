import { test as base, expect, type Browser, type Page } from '@playwright/test';

/** Synthetic seed accounts (see supabase/fixtures/test.sql). Not real people. */
export const USERS = {
  a: { email: 'martina@rambla-sur.test', name: 'Martina Ríos', phone: '+598 0000 0101' },
  b: { email: 'diego@costa-este.test', name: 'Diego Ferrer', phone: '+598 0000 0202' },
  c: { email: 'sofia@bruma.test', name: 'Sofía Laborde', phone: '+598 0000 0303' },
  admin: { email: 'admin@pajarito.test', name: 'Operación pajarito', phone: '' },
  agent: { email: 'ana@carrasco-living.test', name: 'Ana Ferreira', phone: '' },
} as const;
export type UserKey = keyof typeof USERS;
export const PASSWORD = 'Pajarito-Demo-2026';
export const statePath = (u: UserKey) => `e2e/.auth/${u}.json`;

export async function login(page: Page, u: UserKey) {
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(USERS[u].email);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/app\/?$/);
}

/** A page signed in as the given user (separate browser context = separate cookies). */
export async function pageAs(browser: Browser, u: UserKey, opts: Parameters<Browser['newContext']>[0] = {}) {
  const context = await browser.newContext({ storageState: statePath(u), ...opts });
  return { context, page: await context.newPage() };
}

export const test = base;
export { expect };
