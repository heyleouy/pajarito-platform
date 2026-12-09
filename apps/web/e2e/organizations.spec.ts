import { test, expect, login, pageAs, USERS } from './fixtures';
import { latestMail } from './mailpit';

const stamp = () =>
  Math.random()
    .toString(36)
    .replace(/[^a-z]/g, '')
    .slice(0, 5);

test('super admin creates an organization and its admin joins from the emailed invitation', async ({ browser }) => {
  const { page: admin, context } = await pageAs(browser, 'admin');
  const orgName = `Inmobiliaria Prado ${stamp()}`;
  const invitee = `prado-${stamp()}@e2e.test`;

  await admin.goto('/admin/organizations');
  await admin.getByLabel('Nombre', { exact: true }).fill(orgName);
  await admin.getByLabel('Tipo').selectOption('agency');
  await admin.getByRole('button', { name: 'Crear organización' }).click();
  await expect(admin).toHaveURL(/\/admin\/organizations\/[0-9a-f-]{36}$/);
  await expect(admin.getByRole('heading', { level: 1, name: orgName })).toBeVisible();

  const since = new Date(Date.now() - 1000);
  await admin.getByLabel('Nombre y apellido').fill('Carla Prado');
  await admin.getByLabel('Email', { exact: true }).fill(invitee);
  await admin.getByLabel('Rol').selectOption('org_admin');
  await expect(admin.getByLabel('Actividad visible')).toHaveValue('real_estate_agency');
  await admin.getByRole('button', { name: 'Enviar invitación' }).click();
  await expect(admin.getByText(`Invitación enviada a ${invitee}.`)).toBeVisible();
  await expect(admin.getByRole('region', { name: 'Invitaciones pendientes' }).getByText(invitee)).toBeVisible();
  await context.close();

  const mail = await latestMail(invitee, since);
  expect(mail).toContain(orgName);
  const link = mail.match(/https?:\/\/\S+\/invite\?token=[0-9a-f]+/)?.[0];
  expect(link).toBeTruthy();

  // Opened while another account is signed in: the page explains it and offers to sign out first.
  // A fresh sign-in, because signing out revokes the session that the stored admin state shares.
  const signedInContext = await browser.newContext();
  const signedIn = await signedInContext.newPage();
  await login(signedIn, 'admin');
  await signedIn.goto(link!);
  await expect(signedIn.getByText(`Iniciaste sesión como ${USERS.admin.email}.`)).toBeVisible();
  await expect(signedIn.getByLabel('Creá tu contraseña')).toHaveCount(0);
  await signedIn.getByRole('button', { name: 'Cerrar sesión y aceptar' }).click();
  await expect(signedIn).toHaveURL(new RegExp(`/invite\\?token=${new URL(link!).searchParams.get('token')}$`));
  await expect(signedIn.getByLabel('Creá tu contraseña')).toBeVisible();
  await signedInContext.close();

  const guest = await browser.newContext();
  const page = await guest.newPage();
  await page.goto(link!);
  await expect(page.getByText(`Te sumás a ${orgName} como Admin de la organización.`)).toBeVisible();
  await expect(page.getByLabel('Nombre profesional')).toHaveValue('Carla Prado');
  await page.getByLabel('Creá tu contraseña').fill('Prado-Admin-2026');
  await page.getByLabel('Repetí la contraseña').fill('Prado-Admin-2026x');
  await page.getByLabel(/Acepto el código de conducta/).check();
  await page.getByRole('button', { name: 'Aceptar y entrar' }).click();
  await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();

  await page.getByLabel('Creá tu contraseña').fill('Prado-Admin-2026');
  await page.getByLabel('Repetí la contraseña').fill('Prado-Admin-2026');
  await page.getByLabel(/Acepto el código de conducta/).check();
  await page.getByRole('button', { name: 'Aceptar y entrar' }).click();
  await expect(page).toHaveURL(/\/app\/?$/);

  // The new org admin manages their team.
  await page.getByRole('link', { name: 'Equipo' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mi equipo' })).toBeVisible();
  await expect(page.getByText(`Las personas de ${orgName} en pajarito.`)).toBeVisible();
  const agent = `agente-${stamp()}@e2e.test`;
  await page.getByLabel('Nombre y apellido').fill('Bruno Agente');
  await page.getByLabel('Email', { exact: true }).fill(agent);
  await page.getByRole('button', { name: 'Enviar invitación' }).click();
  await expect(page.getByText(`Invitación enviada a ${agent}.`)).toBeVisible();

  // The used link no longer works.
  await page.context().clearCookies();
  await page.goto(link!);
  await expect(page.getByRole('heading', { name: 'Invitación no válida' })).toBeVisible();
  await guest.close();
});

test('quick login with a code sent by email', async ({ page }) => {
  const since = new Date(Date.now() - 1000);
  await page.goto('/login');
  await page.getByRole('link', { name: 'Con código por email' }).click();
  await page.getByLabel('Email').fill(USERS.b.email);
  await page.getByRole('button', { name: 'Enviarme un código' }).click();
  await expect(page.getByText(/te enviamos un código/)).toBeVisible();

  await page.getByLabel('Código').fill('000000');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByText('El código no es válido o venció.')).toBeVisible();

  const code = (await latestMail(USERS.b.email, since)).match(/\b\d{6}\b/)?.[0];
  expect(code).toBeTruthy();
  await page.getByLabel('Código').fill(code!);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/app\/?$/);
});

test('asking for a code reveals nothing about whether the email has an account', async ({ page }) => {
  await page.goto('/login?method=code');
  await page.getByLabel('Email').fill(`nadie-${stamp()}@e2e.test`);
  await page.getByRole('button', { name: 'Enviarme un código' }).click();
  await expect(page.getByText(/Si el email corresponde a una cuenta, te enviamos un código/)).toBeVisible();
  await expect(page.getByLabel('Código')).toBeVisible();
});

test('the admin users list shows when the signed-in admin was last active', async ({ browser }) => {
  const { page, context } = await pageAs(browser, 'admin');
  await page.goto('/app');
  await page.goto(`/admin/users?q=${encodeURIComponent(USERS.admin.email)}`);
  const row = page.locator('.pj-admin-row', { hasText: USERS.admin.email });
  // The marker is written after the response (waitUntil), so allow a reload for it to land.
  await expect(async () => {
    await page.reload();
    await expect(row).toHaveCount(1);
    await expect(row).not.toContainText('Nunca', { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await context.close();
});

test('only org admins get the team page', async ({ browser }) => {
  const asAdmin = await pageAs(browser, 'a');
  await asAdmin.page.goto('/app/team');
  await expect(asAdmin.page.getByRole('heading', { level: 1, name: 'Mi equipo' })).toBeVisible();
  await asAdmin.context.close();

  const asAgent = await pageAs(browser, 'agent');
  await asAgent.page.goto('/app');
  await expect(asAgent.page.getByRole('link', { name: 'Equipo' })).toHaveCount(0);
  const res = await asAgent.page.goto('/app/team');
  expect(res?.status()).toBe(404);
  await asAgent.context.close();
});
