import { expect, pageAs, test } from './fixtures';

test('signed-out visitors are redirected to login, keeping the destination', async ({ page }) => {
  await page.goto('/app/discover?hood=Pocitos');
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fdiscover/);
});

test('professionals cannot open the admin area', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  expect((await page.goto('/admin'))?.status()).toBe(404);
  expect((await page.goto('/admin/users'))?.status()).toBe(404);
  await context.close();
});

test('cross-origin form posts are rejected (CSRF)', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  const res = await page.request.post('/app/notifications', { headers: { Origin: 'https://attacker.example' }, form: { id: '' } });
  expect(res.status()).toBe(403);
  await context.close();
});

test('wrong password shows a generic error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel(/email/i).fill('martina@rambla-sur.test');
  await page.locator('#password').fill('not-the-password');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('alert')).toContainText('Email o contraseña incorrectos');
});

test('public signup is closed: an invalid invitation token is refused', async ({ page }) => {
  await page.goto('/invite?token=not-a-real-token-123');
  await expect(page.getByRole('heading', { level: 1, name: 'Invitación no válida' })).toBeVisible();
  await expect(page.locator('input[name=password]')).toHaveCount(0);
});

test('owners cannot propose to their own demand', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  await page.goto('/app/my-demands');
  await page.locator('.pj-demand a[data-demand-link]').first().click();
  await expect(page.locator('#message')).toHaveCount(0);
  await context.close();
});

test('historical demands are visible but do not accept proposals', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'c');
  await page.goto('/app/discover?scope=historical');
  const first = page.locator('.pj-demand a[data-demand-link]').first();
  await first.click();
  await expect(page.getByText('no admite propuestas')).toBeVisible();
  await expect(page.locator('#message')).toHaveCount(0);
  await context.close();
});

test('security headers are present', async ({ page }) => {
  const res = await page.goto('/login');
  const h = res!.headers();
  expect(h['content-security-policy']).toContain("default-src 'self'");
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('same-origin');
});

test('no CSP violations or console errors on key pages', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b');
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  for (const path of ['/app', '/app/discover', '/app/demands/new', '/app/proposals', '/app/settings']) await page.goto(path, { waitUntil: 'networkidle' });
  expect(problems).toEqual([]);
  await context.close();
});
