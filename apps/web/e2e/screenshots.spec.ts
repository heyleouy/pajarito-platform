/**
 * Visual QA matrix. Run with `pnpm test:screenshots` (SCREENSHOTS=1).
 * Output: apps/web/visual-qa/<locale>/<theme>/<page>@<width>.png (git-ignored; a curated
 * subset is copied to docs/screenshots by scripts/curate-screenshots.sh).
 * Theme is driven by prefers-color-scheme with the "system" preference.
 */
import { mkdirSync } from 'node:fs';
import type { APIRequestContext, Page } from '@playwright/test';
import { expect, pageAs, test, type UserKey } from './fixtures';

const LOCALES = ['es-UY', 'en-US', 'pt-BR', 'zh-CN'] as const;
const THEMES = ['dark', 'light'] as const;
const ALL_WIDTHS = [320, 390, 430, 768, 1024, 1280, 1440, 1920];
const KEY_WIDTHS = [390, 1440];
const OUT = 'visual-qa';

interface Shot {
  name: string;
  as: UserKey | null;
  path: string | ((p: Page) => Promise<string>);
  widths: number[];
}

const firstHref = (list: string, selector: string) => async (p: Page) => {
  await p.goto(list);
  const href = await p.locator(selector).first().getAttribute('href');
  expect(href).toBeTruthy();
  return href!;
};

const SHOTS: Shot[] = [
  { name: 'dashboard', as: 'a', path: '/app', widths: ALL_WIDTHS },
  { name: 'discover', as: 'b', path: '/app/discover', widths: ALL_WIDTHS },
  { name: 'landing', as: null, path: '/', widths: KEY_WIDTHS },
  { name: 'login', as: null, path: '/login', widths: KEY_WIDTHS },
  { name: 'invite', as: null, path: '/invite?token=demo-invitation-token-0001', widths: KEY_WIDTHS },
  { name: 'discover-historical', as: 'b', path: '/app/discover?scope=historical', widths: KEY_WIDTHS },
  { name: 'demand-detail', as: 'c', path: firstHref('/app/discover', '.pj-demand a[data-demand-link]'), widths: KEY_WIDTHS },
  { name: 'demand-new', as: 'a', path: '/app/demands/new', widths: KEY_WIDTHS },
  { name: 'my-demands', as: 'a', path: '/app/my-demands', widths: KEY_WIDTHS },
  { name: 'proposals', as: 'a', path: '/app/proposals', widths: KEY_WIDTHS },
  { name: 'proposal-pending', as: 'a', path: firstHref('/app/proposals?tab=pending', '.pj-row-link'), widths: KEY_WIDTHS },
  { name: 'proposal-matched', as: 'a', path: firstHref('/app/proposals?tab=matched', '.pj-row-link'), widths: KEY_WIDTHS },
  { name: 'connection', as: 'a', path: firstHref('/app/connections', '.pj-row-link'), widths: KEY_WIDTHS },
  { name: 'notifications', as: 'a', path: '/app/notifications', widths: KEY_WIDTHS },
  { name: 'profile', as: 'a', path: '/app/profile', widths: KEY_WIDTHS },
  { name: 'settings', as: 'a', path: '/app/settings', widths: KEY_WIDTHS },
  { name: 'admin', as: 'admin', path: '/admin', widths: KEY_WIDTHS },
  { name: 'admin-users', as: 'admin', path: '/admin/users', widths: KEY_WIDTHS },
  { name: 'admin-moderation', as: 'admin', path: '/admin/moderation', widths: KEY_WIDTHS },
  { name: 'not-found', as: 'a', path: '/app/does-not-exist', widths: KEY_WIDTHS },
];

async function setLocale(req: APIRequestContext, baseURL: string, locale: string) {
  const res = await req.post('/api/preferences', { headers: { Origin: baseURL }, form: { locale, theme: 'system', next: '/' }, maxRedirects: 0 });
  expect(res.status()).toBe(303);
}

test.describe.configure({ mode: 'serial' });

for (const locale of LOCALES) {
  test(`screenshots · ${locale}`, async ({ browser, baseURL }) => {
    for (const shot of SHOTS) {
      for (const theme of THEMES) {
        const dir = `${OUT}/${locale}/${theme}`;
        mkdirSync(dir, { recursive: true });
        const { page, context } = shot.as
          ? await pageAs(browser, shot.as, { colorScheme: theme, locale })
          : await (async () => {
              const context = await browser.newContext({ colorScheme: theme, locale });
              return { context, page: await context.newPage() };
            })();
        await setLocale(context.request, baseURL!, locale);
        await page.setViewportSize({ width: 1440, height: 900 });
        const url = typeof shot.path === 'string' ? shot.path : await shot.path(page);
        for (const width of shot.widths) {
          await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
          await page.goto(url);
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({ path: `${dir}/${shot.name}@${width}.png`, fullPage: true, animations: 'disabled' });
        }
        await context.close();
      }
    }
  });
}

test('restore es-UY preferences for seeded users', async ({ browser, baseURL }) => {
  for (const u of ['a', 'b', 'c', 'admin'] as UserKey[]) {
    const { context } = await pageAs(browser, u);
    await setLocale(context.request, baseURL!, 'es-UY');
    await context.close();
  }
});
