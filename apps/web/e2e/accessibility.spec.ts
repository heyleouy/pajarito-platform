/** Automated WCAG 2.2 A/AA checks (axe). Automated checks catch a subset; see docs/ACCESSIBILITY.md for manual checks. */
import AxeBuilder from '@axe-core/playwright';
import { expect, pageAs, test, type UserKey } from './fixtures';

const PAGES: { path: string; as: UserKey | null }[] = [
  { path: '/', as: null },
  { path: '/login', as: null },
  { path: '/login?method=code', as: null },
  { path: '/invite?token=demo-invitation-token-0001', as: null },
  { path: '/app', as: 'a' },
  { path: '/app/discover', as: 'b' },
  { path: '/app/discover?scope=historical', as: 'b' },
  { path: '/app/demands/new', as: 'a' },
  { path: '/app/my-demands', as: 'a' },
  { path: '/app/proposals', as: 'a' },
  { path: '/app/connections', as: 'a' },
  { path: '/app/notifications', as: 'a' },
  { path: '/app/profile', as: 'a' },
  { path: '/app/settings', as: 'a' },
  { path: '/app/team', as: 'a' },
  { path: '/admin', as: 'admin' },
  { path: '/admin/organizations', as: 'admin' },
  { path: '/admin/organizations/0a000000-0000-4000-8000-000000000008', as: 'admin' },
  { path: '/admin/users', as: 'admin' },
  { path: '/admin/users/00000000-0000-4000-8000-000000000015', as: 'admin' },
  { path: '/admin/invitations', as: 'admin' },
  { path: '/admin/moderation', as: 'admin' },
];

for (const scheme of ['dark', 'light'] as const) {
  for (const p of PAGES) {
    test(`${p.path} has no WCAG A/AA violations (${scheme})`, async ({ browser }) => {
      const { page, context } = p.as
        ? await pageAs(browser, p.as, { colorScheme: scheme })
        : { context: await browser.newContext({ colorScheme: scheme }), page: null };
      const pg = page ?? (await context.newPage());
      await pg.goto(p.path);
      const results = await new AxeBuilder({ page: pg }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const summary = results.violations.map(
        (v) =>
          `${v.id} (${v.impact}): ${v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(' '))
            .join(' | ')}`,
      );
      expect(summary, summary.join('\n')).toEqual([]);
      await context.close();
    });
  }
}

test('demand and proposal detail pages pass axe', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  await page.goto('/app/proposals?tab=matched');
  await page.locator('.pj-row-link').first().click();
  for (const url of [page.url()]) {
    await page.goto(url);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  }
  await page.locator('a[href^="/app/demands/"]').first().click();
  const r2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(r2.violations.map((v) => v.id)).toEqual([]);
  await context.close();
});

test('keyboard: skip link moves focus to main content', async ({ page }) => {
  await page.goto('/'); // no autofocus on the landing page
  await page.keyboard.press('Tab');
  await expect(page.locator('.pj-skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('keyboard: Ctrl+K inside a form field keeps the page and the typed text', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  await page.goto('/app/demands/new');
  const field = page.locator('#requirements');
  await field.fill('Con terraza y garaje');
  await field.press('Control+k');
  await expect(page).toHaveURL(/\/app\/demands\/new$/);
  await expect(field).toHaveValue('Con terraza y garaje');
  await context.close();
});
