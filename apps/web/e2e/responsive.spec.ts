/** Navigation pattern per breakpoint (docs/RESPONSIVE-DESIGN.md) and no horizontal overflow. */
import { expect, pageAs, test } from './fixtures';

const CASES = [
  { width: 320, nav: 'bottom' },
  { width: 390, nav: 'bottom' },
  { width: 768, nav: 'dock' },
  { width: 1024, nav: 'dock' },
  { width: 1280, nav: 'dock' },
  { width: 1920, nav: 'dock' },
] as const;

for (const c of CASES) {
  test(`${c.width}px uses ${c.nav} navigation without horizontal scroll`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width: c.width, height: 900 } });
    for (const path of ['/app', '/app/discover', '/app/proposals', '/app/demands/new', '/app/profile']) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
    }
    // Floating pill: five primary destinations below 768px, every destination from 768px.
    const bottom = page.locator('.pj-bottom-nav');
    const dock = page.locator('.pj-dock');
    const visible = c.nav === 'bottom' ? bottom : dock;
    await expect(visible).toBeVisible();
    await expect(c.nav === 'bottom' ? dock : bottom).toBeHidden();
    const box = (await visible.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - c.width / 2)).toBeLessThanOrEqual(1);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(c.width);
    // Every destination is reachable: no link is clipped out of the pill.
    for (const link of await visible.getByRole('link').all()) {
      const b = (await link.boundingBox())!;
      expect(b.x >= box.x && b.x + b.width <= box.x + box.width, `${await link.innerText()} is clipped`).toBe(true);
    }
    await context.close();
  });
}

test('mobile: filters open in a bottom sheet and apply', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b', { viewport: { width: 390, height: 844 } });
  await page.goto('/app/discover');
  await page.getByRole('link', { name: /Filtros/ }).click();
  const sheet = page.locator('#filters-sheet');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('checkbox', { name: /^Pocitos/ }).check();
  await sheet.getByRole('button', { name: 'Ver resultados' }).click();
  await expect(page).toHaveURL(/hood=Pocitos/);
  await context.close();
});

for (const width of [1024, 1440]) {
  test(`desktop ${width}: a card opens in a centered modal that closes and fits`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width, height: 900 } });
    await page.goto('/app/discover');
    const link = page.locator('.pj-demand a[data-demand-link]').first();
    const title = await link.innerText();
    await link.click();
    const drawer = page.locator('#demand-drawer');
    await expect(drawer).toBeVisible();
    await expect(page).toHaveURL(/selected=/);
    await expect(drawer.locator('h3').first()).toHaveText(title);
    // The modal is centered and inside the viewport (polls past the open animation).
    await expect
      .poll(async () => {
        const box = (await drawer.boundingBox()) ?? { x: 0, width: 0 };
        return Math.abs(box.x + box.width / 2 - width / 2) <= 1 && box.x >= 0 && box.x + box.width <= width;
      })
      .toBe(true);
    const body = drawer.locator('[data-drawer-body]');
    expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(page).not.toHaveURL(/selected=/);
    await context.close();
  });
}

test('filters dialog content stays inside the dialog', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b', { viewport: { width: 1280, height: 900 } });
  await page.goto('/app/discover');
  await page.getByRole('link', { name: /Filtros/ }).click();
  const sheet = page.locator('#filters-sheet');
  await expect(sheet).toBeVisible();
  const overflow = await sheet.evaluate((pane) => {
    const right = pane.getBoundingClientRect().right;
    return Math.max(0, ...[...pane.querySelectorAll('*')].map((el) => el.getBoundingClientRect().right - right));
  });
  expect(overflow).toBeLessThanOrEqual(0);
  await context.close();
});

test('appearance menu lists the options, defaults to dark and applies the choice', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('details[data-menu] > summary').first().click();
  const items = page.locator('.pj-menu__item');
  await expect(items).toHaveCount(3);
  await expect(page.locator('.pj-menu__item[aria-pressed="true"]')).toHaveAttribute('value', 'dark');
  await page.locator('.pj-menu__item[value="light"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await context.close();
});

test('account section links land below the sticky top bar', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a', { viewport: { width: 1280, height: 720 } });
  await page.goto('/app/profile');
  for (const id of ['contact', 'organization', 'security']) {
    await page.locator(`.pj-nav__link[href="/app/profile#${id}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    const heading = page.locator(`#${id} h2`).first();
    const top = await heading.evaluate((el) => el.getBoundingClientRect().top);
    const bar = await page.locator('.pj-topbar').evaluate((el) => el.getBoundingClientRect().bottom);
    // Either scrolled so the heading sits under the bar, or (end of page) still fully visible.
    expect(top).toBeGreaterThanOrEqual(bar);
  }
  await context.close();
});
