/** Navigation pattern per breakpoint (docs/RESPONSIVE-DESIGN.md) and no horizontal overflow. */
import { expect, pageAs, test } from './fixtures';

const CASES = [
  { width: 320, nav: 'bottom' },
  { width: 390, nav: 'bottom' },
  { width: 768, nav: 'header' },
  { width: 1024, nav: 'header' },
  { width: 1280, nav: 'header' },
  { width: 1920, nav: 'header' },
] as const;

for (const c of CASES) {
  test(`${c.width}px uses ${c.nav} navigation without horizontal scroll`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width: c.width, height: 900 } });
    for (const path of ['/app', '/app/discover', '/app/proposals', '/app/demands/new', '/app/profile']) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
    }
    // Fluid Command: the mode switcher lives in the command header from 768px; phones get the floating dock.
    const bottom = page.locator('.pj-bottom-nav');
    const modes = page.locator('.pj-modes');
    if (c.nav === 'bottom') {
      await expect(bottom).toBeVisible();
      await expect(modes).toBeHidden();
    } else {
      await expect(bottom).toBeHidden();
      await expect(modes).toBeVisible();
      await expect(page.locator('.pj-cmd-trigger')).toBeVisible();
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

for (const width of [768, 900]) {
  test(`tablet ${width}: a card opens in a right-hand drawer that closes and fits`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width, height: 900 } });
    await page.goto('/app/discover');
    const link = page.locator('.pj-demand a[data-demand-link]').first();
    const title = await link.innerText();
    await link.click();
    const drawer = page.locator('#demand-drawer');
    await expect(drawer).toBeVisible();
    await expect(page).toHaveURL(/selected=/);
    await expect(drawer.locator('h3').first()).toHaveText(title);
    // Drawer is anchored to the right edge and its content never scrolls sideways.
    // (polls past the slide-in animation)
    await expect
      .poll(async () => Math.round(((await drawer.boundingBox()) ?? { x: 0, width: 0 }).x + ((await drawer.boundingBox()) ?? { width: 0 }).width))
      .toBe(width);
    const body = drawer.locator('[data-drawer-body]');
    expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(page).not.toHaveURL(/selected=/);
    await context.close();
  });
}

for (const width of [1024, 1440]) {
  test(`desktop ${width}: the first result is inspected in a docked panel that follows the list`, async ({ browser }) => {
    const { page, context } = await pageAs(browser, 'b', { viewport: { width, height: 900 } });
    await page.goto('/app/discover');
    const panel = page.locator('#demand-drawer');
    await expect(panel).toBeVisible();
    const links = page.locator('.pj-demand a[data-demand-link]');
    await expect(panel.locator('h3').first()).toHaveText(await links.first().innerText());
    // Docked beside the list, not overlaying it: it ends inside the viewport and the list stays interactive.
    const box = (await panel.boundingBox())!;
    expect(box.x + box.width).toBeLessThan(width);
    const second = links.nth(1);
    const title = await second.innerText();
    await second.click();
    await expect(page).toHaveURL(/selected=/);
    await expect(panel.locator('h3').first()).toHaveText(title);
    await expect(panel).toBeVisible();
    await context.close();
  });
}

test('filters dialog content stays inside the dialog', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b', { viewport: { width: 1280, height: 900 } });
  await page.goto('/app/discover');
  await page.getByRole('link', { name: /Filtros/ }).click();
  const dialog = page.locator('#filters-sheet');
  await expect(dialog).toBeVisible();
  const overflow = await dialog.evaluate((pane) => {
    const right = pane.getBoundingClientRect().right;
    return Math.max(0, ...[...pane.querySelectorAll('*')].map((el) => el.getBoundingClientRect().right - right));
  });
  expect(overflow).toBeLessThanOrEqual(0);
  await context.close();
});

test('command palette opens with the shortcut, filters routes and closes with Escape', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b', { viewport: { width: 1280, height: 900 } });
  await page.goto('/app');
  await page.keyboard.press('Control+k');
  const palette = page.locator('#cmd-palette');
  await expect(palette).toBeVisible();
  await page.locator('#cmd-input').fill('propuestas');
  await expect(palette.locator('a[href="/app/proposals"]')).toBeVisible();
  await expect(palette.locator('a[href="/app/connections"]')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();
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
