/**
 * Mandatory acceptance scenario (prompts/01-MASTER-MVP.md):
 * A publishes Apartment / Parque Miramar / USD 300,000 / 2 bedrooms / Residence.
 * B finds it with filters and sends a private proposal. C (unrelated) cannot see the
 * interaction or contacts. A confirms interest, both accept, contacts are revealed to A and B only.
 */
import { USERS, expect, pageAs, test } from './fixtures';

test.describe.configure({ mode: 'serial' });

let demandUrl = '';
let demandRef = '';
let proposalUrl = '';
let connectionUrl = '';

test('A publishes the demand after reviewing it, without exposing the client', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  await page.goto('/app/demands/new');
  await page.getByRole('radio', { name: 'Apartamento' }).check({ force: true });
  await page.locator('#neighborhood').fill('Parque Miramar');
  await page.locator('#budget_max').fill('300000');
  await page.getByRole('radio', { name: '2', exact: true }).check({ force: true });
  await page.getByRole('radio', { name: 'Residencia', exact: true }).check({ force: true });

  // Live privacy warning for contact data, then blocked server-side as well.
  await page.locator('#requirements').fill('Cliente: llamar al 099 123 456');
  await expect(page.locator('[data-privacy-warnings]')).toContainText(/datos de contacto/i);
  await page.getByRole('button', { name: /Revisar pedido/ }).click();
  await expect(page.locator('#requirements')).toHaveAttribute('aria-invalid', 'true');

  await page.locator('#requirements').fill('Preferentemente con terraza y buena luz natural.');
  await page.getByRole('button', { name: /Revisar pedido/ }).click();
  await expect(page.getByRole('heading', { name: 'Revisá antes de publicar' })).toBeVisible();
  await expect(page.getByText('US$ 300.000').or(page.getByText('USD 300.000')).first()).toBeVisible();
  await page.getByRole('button', { name: 'Publicar pedido' }).click();

  await expect(page).toHaveURL(/\/app\/demands\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('status').filter({ hasText: 'Pedido publicado' })).toBeVisible();
  demandUrl = new URL(page.url()).pathname;
  demandRef = (await page.locator('.pj-demand-hero .pj-eyebrow').innerText()).match(/REQ-\d+/)![0];
  await context.close();
});

test('B discovers it with search filters and sends a private proposal', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b');
  await page.goto('/app/discover?hood=Parque%20Miramar&type=apartment&beds=2&purpose=residence&max=300000&period=24h');
  const card = page.locator('.pj-demand', { hasText: demandRef });
  await expect(card).toBeVisible();
  await expect(card).toContainText('Cliente confidencial');
  await expect(card).not.toContainText(USERS.a.name);

  await page.goto(demandUrl);
  await expect(page.locator('main')).not.toContainText(USERS.a.name);
  await expect(page.locator('main')).not.toContainText(USERS.a.phone);
  await page.locator('#message').fill('Tengo un apartamento de 2 dormitorios en Parque Miramar, listo para entregar, con terraza.');
  await page.getByRole('button', { name: 'Enviar propuesta' }).click();
  await expect(page).toHaveURL(/\/app\/proposals\/[0-9a-f-]{36}$/);
  await expect(page.locator('[data-status="proposal_sent"]').first()).toBeVisible();
  proposalUrl = new URL(page.url()).pathname;

  // One open proposal per demand: the form is replaced by a link to it.
  await page.goto(demandUrl);
  await expect(page.getByRole('link', { name: 'Ver mi propuesta' })).toBeVisible();
  await context.close();
});

test('C (third professional) cannot access the proposal', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'c');
  const res = await page.goto(proposalUrl);
  expect(res?.status()).toBe(404);
  await expect(page.locator('main')).not.toContainText(USERS.b.name);
  await context.close();
});

test('A sees the proposal by category only and confirms interest', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  await page.goto('/app/proposals?tab=pending');
  await page.locator(`a[href="${proposalUrl}"]`).click();
  await expect(page.locator('main')).not.toContainText(USERS.b.name);
  await expect(page.locator('main')).toContainText('Desarrolladora');
  await page.locator('#message').fill('Nos interesa. Coordinemos una visita cuando se habilite el contacto.');
  await page.getByRole('button', { name: 'Confirmar interés' }).click();
  await expect(page.locator('[data-status="interest_confirmed"]').first()).toBeVisible();
  await context.close();
});

test('B accepts first; contacts stay hidden until both accept', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'b');
  await page.goto(proposalUrl);
  await page.getByRole('link', { name: 'Aceptar conexión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar conexión' }).click();
  await expect(page.locator('[data-status="awaiting_acceptance"]').first()).toBeVisible();
  await expect(page.locator('main')).not.toContainText(USERS.a.phone);
  await context.close();
});

test('A accepts; the match is created and contacts are revealed to both parties', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'a');
  await page.goto(proposalUrl);
  await page.getByRole('link', { name: 'Aceptar conexión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aceptar conexión' }).click();
  await expect(page).toHaveURL(/\/app\/connections\/[0-9a-f-]{36}$/);
  connectionUrl = new URL(page.url()).pathname;
  await expect(page.getByRole('heading', { name: USERS.b.name })).toBeVisible();
  await expect(page.locator('main')).toContainText(USERS.b.phone);
  await context.close();

  const b = await pageAs(browser, 'b');
  await b.page.goto(connectionUrl);
  await expect(b.page.getByRole('heading', { name: USERS.a.name })).toBeVisible();
  await expect(b.page.locator('main')).toContainText(USERS.a.phone);
  await b.context.close();
});

test('C still cannot access the connection or contacts', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'c');
  const res = await page.goto(connectionUrl);
  expect(res?.status()).toBe(404);
  await expect(page.locator('body')).not.toContainText(USERS.a.phone);
  await expect(page.locator('body')).not.toContainText(USERS.b.phone);
  await page.goto('/app/connections');
  await expect(page.locator('main')).not.toContainText(USERS.b.name);
  await context.close();
});

test('the admin sees the audit trail but not the contacts', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'admin');
  await page.goto('/admin/audit?action=contact.disclosed');
  await expect(page.locator('.pj-audit-item')).not.toHaveCount(0);
  expect((await page.goto(connectionUrl))?.status()).toBe(404);
  await context.close();
});
