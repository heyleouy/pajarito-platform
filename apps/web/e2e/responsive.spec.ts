/** Navigation pattern per breakpoint (docs/RESPONSIVE-DESIGN.md) and no horizontal overflow. */
import { expect, pageAs, test } from './fixtures';

const CASES = [
  { width: 320, nav: 'bottom' },
  { width: 390, nav: 'bottom' },
  { width: 768, nav: 'rail' },
  { width: 1024, nav: 'compact' },
  { width: 1280, nav: 'sidebar' },
  { width: 1920, nav: 'sidebar' },
] as const;

for (const c of CASES) {
  test(`${c.width}px uses ${c.nav} navigation without horizontal scroll`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width: c.width, height: 900 } });
    for (const path of ['/app', '/app/discover', '/app/proposals', '/app/demands/new', '/app/profile']) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
    }
    const bottom = page.locator('.pj-bottom-nav');
    const sidebar = page.locator('.pj-sidebar');
    if (c.nav === 'bottom') {
      await expect(bottom).toBeVisible();
      await expect(sidebar).toBeHidden();
    } else {
      await expect(bottom).toBeHidden();
      await expect(sidebar).toBeVisible();
      await expect(sidebar.getByRole('link').first()).toBeVisible();
      const w = await sidebar.evaluate((el) => el.getBoundingClientRect().width);
      // Labelled sidebar (full or compact) vs icon rail. Exact widths belong to each concept
      // (this one floats a 208px sidebar at every desktop width).
      if (c.nav === 'rail') expect(w).toBeLessThan(120);
      else {
        expect(w).toBeGreaterThan(180);
        if (c.nav === 'compact') expect(w).toBeLessThan(240);
      }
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
  test(`desktop ${width}: a card opens in a right-hand drawer that closes and fits`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width, height: 900 } });
    await page.goto('/app/discover');
    const link = page.locator('.pj-demand a[data-demand-link]').first();
    const title = await link.innerText();
    await link.click();
    const drawer = page.locator('#demand-drawer');
    await expect(drawer).toBeVisible();
    await expect(page).toHaveURL(/selected=/);
    await expect(drawer.locator('h3').first()).toHaveText(title);
    // Drawer is anchored to the right edge (flush, or inset up to 24px when it floats), fully
    // inside the viewport, and its content never scrolls sideways.
    // (polls past the slide-in animation)
    const box = async () => (await drawer.boundingBox()) ?? { x: 0, width: 0 };
    await expect.poll(async () => width - Math.round((await box()).x + (await box()).width)).toBeGreaterThanOrEqual(0);
    expect(width - Math.round((await box()).x + (await box()).width)).toBeLessThanOrEqual(24);
    expect((await box()).x).toBeGreaterThanOrEqual(0);
    const body = drawer.locator('[data-drawer-body]');
    expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(page).not.toHaveURL(/selected=/);
    await context.close();
  });
}

test('filter panel content stays inside the panel', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b', { viewport: { width: 1280, height: 900 } });
  await page.goto('/app/discover');
  const overflow = await page.locator('.pj-filters-pane').evaluate((pane) => {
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
