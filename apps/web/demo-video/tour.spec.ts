/**
 * Product tour recorded as one continuous browser video, driven scene by scene from
 * narration.json. Each scene lasts at least as long as its narration (out/durations.json),
 * and its start time is written to out/timeline.json so build.py can place the voice.
 * Cast: two fictional demo accounts (pnpm db:seed:demo). make.sh grants A admin rights for
 * the admin scenes and revokes them afterwards.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Browser, type Locator } from '@playwright/test';

const dir = import.meta.dirname;
const durations: Record<string, number> = JSON.parse(readFileSync(resolve(dir, 'out/durations.json'), 'utf8'));
const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? '';
const SIZE = { width: 1920, height: 1080 };
const CAST = {
  a: { email: 'martin.techera42@inmobiliaria-puerto-esco.demo.test', caption: 'Martín Techera · Agente · Inmobiliaria Puerto Escondido' },
  b: { email: 'agustina.pereira104@torres-del-sur-desarroll.demo.test', caption: 'Agustina Pereira · Desarrolladora · Torres del Sur Desarrollos' },
} as const;
type Who = keyof typeof CAST;

/** Fake cursor and a lower-third caption: Playwright videos show neither the pointer nor who is acting. */
const OVERLAY = `(() => {
  const mount = () => {
    if (document.getElementById('__demo_cursor')) return;
    const c = document.createElement('div');
    c.id = '__demo_cursor';
    c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(121,201,180,.35);border:2px solid #79C9B4;box-shadow:0 0 0 4px rgba(17,29,43,.35);z-index:2147483647;pointer-events:none;transition:transform .12s ease;transform:translate(var(--x,-100px),var(--y,-100px))';
    document.documentElement.appendChild(c);
    const last = sessionStorage.getItem('__demo_xy');
    if (last) { const [x, y] = last.split(','); c.style.setProperty('--x', x + 'px'); c.style.setProperty('--y', y + 'px'); }
    addEventListener('mousemove', (e) => { c.style.setProperty('--x', e.clientX + 'px'); c.style.setProperty('--y', e.clientY + 'px'); sessionStorage.setItem('__demo_xy', e.clientX + ',' + e.clientY); }, true);
    addEventListener('mousedown', () => { c.style.background = 'rgba(121,201,180,.8)'; }, true);
    addEventListener('mouseup', () => { c.style.background = 'rgba(121,201,180,.35)'; }, true);
    const text = sessionStorage.getItem('__demo_caption');
    if (text) {
      const cap = document.createElement('div');
      cap.id = '__demo_caption';
      cap.textContent = text;
      cap.style.cssText = 'position:fixed;right:32px;bottom:32px;z-index:2147483646;pointer-events:none;padding:12px 20px;border-radius:999px;background:rgba(17,29,43,.92);border:1px solid #79C9B4;color:#E6EEF2;font:600 18px/1.2 Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)';
      document.documentElement.appendChild(cap);
    }
  };
  const safe = () => { try { mount(); } catch {} };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', safe); else safe();
})();`;

async function signIn(browser: Browser, who: Who) {
  const ctx = await browser.newContext({ viewport: SIZE, baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel(/email/i).fill(CAST[who].email);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/app\/?$/);
  const { cookies } = await ctx.storageState();
  await ctx.close();
  return cookies;
}

test('product tour', async ({ browser }) => {
  expect(PASSWORD, 'SEED_DEMO_PASSWORD').not.toBe('');
  const cookiesOf = { a: await signIn(browser, 'a'), b: await signIn(browser, 'b') };

  const context = await browser.newContext({
    viewport: SIZE,
    recordVideo: { dir: resolve(dir, 'out/raw'), size: SIZE },
    baseURL: test.info().project.use.baseURL,
  });
  await context.addInitScript(OVERLAY);
  const t0 = Date.now();
  const page = await context.newPage();
  // Real accounts must never appear on camera: check every page that loads.
  const real = (process.env.SEED_SUPERADMIN_EMAIL ?? '').toLowerCase();
  const leaks: string[] = [];
  page.on('load', async () => {
    const text = (
      await page
        .locator('body')
        .innerText()
        .catch(() => '')
    ).toLowerCase();
    if (real && text.includes(real)) leaks.push(page.url());
  });
  const timeline: { id: string; at: number; dur: number }[] = [];

  const pause = (ms: number) => page.waitForTimeout(ms);
  async function scene(id: string, run: () => Promise<void>, tail = 700) {
    const dur = durations[id];
    if (dur === undefined) throw new Error(`no narration for scene ${id}`);
    const start = Date.now();
    timeline.push({ id, at: (start - t0) / 1000, dur });
    await run();
    const left = dur * 1000 + tail - (Date.now() - start);
    if (left > 0) await pause(left);
  }
  async function moveTo(target: Locator) {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    if (!box) throw new Error('target not visible');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 24 });
    await pause(180);
  }
  async function click(target: Locator) {
    await moveTo(target);
    await target.click();
  }
  async function type(target: Locator, text: string) {
    await click(target);
    await target.fill('');
    await target.pressSequentially(text, { delay: 28 });
  }
  async function scrollBy(y: number) {
    await page.evaluate((dy) => window.scrollBy({ top: dy, behavior: 'smooth' }), y);
    await pause(900);
  }
  async function become(who: Who) {
    await context.clearCookies();
    await context.addCookies(cookiesOf[who]);
    await page.evaluate((c) => sessionStorage.setItem('__demo_caption', c), CAST[who].caption).catch(() => {});
  }
  async function card(title: string, subtitle: string) {
    await page.goto('about:blank');
    await page.setContent(`<!doctype html><html><body style="margin:0;height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,#1B2A3A,#0D1722 70%);font-family:Inter,system-ui,sans-serif;color:#E6EEF2">
      <div style="text-align:center"><div style="font-size:120px;font-weight:700;letter-spacing:-2px">pajarito</div>
      <div style="margin-top:16px;font-size:34px;color:#79C9B4">${title}</div>
      <div style="margin-top:28px;font-size:24px;color:#9FB3C2;max-width:1100px;line-height:1.5">${subtitle}</div></div></body></html>`);
  }

  let demandUrl = '';
  let demandRef = '';
  let proposalUrl = '';

  await scene('intro', () => card('Me lo contó un pajarito', 'Pedidos inmobiliarios confidenciales entre profesionales'), 1200);

  await scene('login', async () => {
    await page.goto('/login');
    await page.evaluate(() => sessionStorage.setItem('__demo_caption', ''));
    await pause(600);
    const codeTab = page.getByRole('link', { name: 'Con código por email' });
    if (await codeTab.isVisible()) {
      await click(codeTab);
      await pause(1200);
      await click(page.getByRole('link', { name: 'Con contraseña' }));
    }
    await type(page.getByLabel(/email/i), CAST.a.email);
    await moveTo(page.locator('#password'));
    await page.locator('#password').fill(PASSWORD);
    await click(page.getByRole('button', { name: 'Ingresar' }));
    await expect(page).toHaveURL(/\/app\/?$/);
    await context.clearCookies();
    await context.addCookies(cookiesOf.a);
  });

  await scene('home', async () => {
    await page.evaluate((c) => sessionStorage.setItem('__demo_caption', c), CAST.a.caption);
    await page.reload();
    await pause(1500);
    await scrollBy(450);
    await pause(1200);
    await scrollBy(-450);
  });

  await scene('publish', async () => {
    await click(page.getByRole('link', { name: 'Publicar un pedido' }).first());
    await expect(page).toHaveURL(/\/app\/demands\/new/);
    await click(page.getByRole('radio', { name: 'Apartamento' }));
    await type(page.locator('#neighborhood'), 'Parque Miramar');
    await type(page.locator('#budget_max'), '300000');
    await click(page.getByRole('radio', { name: '2', exact: true }));
    await click(page.getByRole('radio', { name: 'Residencia', exact: true }));
  });

  await scene('privacy', async () => {
    await type(page.locator('#requirements'), 'Cliente: llamar al 099 123 456');
    await expect(page.locator('[data-privacy-warnings]')).toContainText(/datos de contacto/i);
    await moveTo(page.locator('[data-privacy-warnings]'));
    await pause(1500);
    await type(page.locator('#requirements'), 'Preferentemente con terraza y buena luz natural.');
  });

  await scene('review', async () => {
    await click(page.getByRole('button', { name: /Revisar pedido/ }));
    await expect(page.getByRole('heading', { name: 'Revisá antes de publicar' })).toBeVisible();
    await pause(1800);
    await click(page.getByRole('button', { name: 'Publicar pedido' }));
    await expect(page).toHaveURL(/\/app\/demands\/[0-9a-f-]{36}$/);
    demandUrl = new URL(page.url()).pathname;
    demandRef = (await page.locator('.pj-demand-hero .pj-eyebrow').innerText()).match(/REQ-\d+/)![0];
  });

  await scene('discover', async () => {
    await become('b');
    await page.goto('/app/discover');
    await pause(1500);
    await page.goto('/app/discover?hood=Parque%20Miramar&type=apartment&beds=2&purpose=residence&max=300000');
    await expect(page.locator('.pj-demand', { hasText: demandRef })).toBeVisible();
    await moveTo(page.locator('.pj-demand', { hasText: demandRef }));
  });

  await scene('drawer', async () => {
    await click(page.locator('.pj-demand', { hasText: demandRef }).locator('a[data-demand-link]'));
    await expect(page.locator('[data-demand-drawer]')).toBeVisible();
    await pause(2500);
    await page.keyboard.press('Escape');
  });

  await scene('propose', async () => {
    await page.goto(demandUrl);
    await type(page.locator('#message'), 'Tengo un apartamento de 2 dormitorios en Parque Miramar, listo para entregar, con terraza.');
    await click(page.getByRole('button', { name: 'Enviar propuesta' }));
    await expect(page).toHaveURL(/\/app\/proposals\/[0-9a-f-]{36}$/);
    proposalUrl = new URL(page.url()).pathname;
  });

  await scene('respond', async () => {
    await become('a');
    await page.goto('/app/proposals?tab=pending');
    await click(page.locator(`a[href="${proposalUrl}"]`).first());
    await pause(1200);
    await type(page.locator('#message'), 'Nos interesa. Coordinemos una visita.');
    await click(page.getByRole('button', { name: 'Confirmar interés' }));
    await expect(page.locator('[data-status="interest_confirmed"]').first()).toBeVisible();
  });

  await scene('notify', async () => {
    await become('b');
    await page.goto('/app/notifications');
    await pause(1800);
    await page.goto(proposalUrl);
    await click(page.getByRole('link', { name: 'Aceptar conexión' }));
    await click(page.getByRole('dialog').getByRole('button', { name: 'Aceptar conexión' }));
    await expect(page.locator('[data-status="awaiting_acceptance"]').first()).toBeVisible();
  });

  await scene('connect', async () => {
    await become('a');
    await page.goto(proposalUrl);
    await click(page.getByRole('link', { name: 'Aceptar conexión' }));
    await click(page.getByRole('dialog').getByRole('button', { name: 'Aceptar conexión' }));
    await expect(page).toHaveURL(/\/app\/connections\/[0-9a-f-]{36}$/);
    await pause(1200);
    await moveTo(
      page
        .locator('main')
        .getByText(/@.*demo\.test/)
        .first(),
    );
  });

  await scene('admin', async () => {
    await page.evaluate(() => sessionStorage.setItem('__demo_caption', 'Administración de pajarito'));
    await page.goto('/admin');
    await pause(2200);
    await click(page.getByRole('link', { name: 'Organizaciones' }).first());
    await pause(2000);
    // Filtered to one demo organization, so the list shows demo accounts only.
    await page.goto('/admin/users?q=Puerto%20Escondido');
    await moveTo(page.locator('#q'));
    await pause(1500);
  });

  await scene('audit', async () => {
    await click(page.getByRole('link', { name: 'Auditoría' }).first());
    await pause(1500);
    await moveTo(page.locator('tbody tr').first());
  });

  await scene('outro', () => card('Me lo contó un pajarito', 'Pedidos confidenciales · Propuestas privadas · Conexiones seguras'), 4500);

  await page.close();
  await context.close();
  expect(leaks, 'pages showing a real account').toEqual([]);
  const video = await page.video()!.path();
  writeFileSync(resolve(dir, 'out/timeline.json'), JSON.stringify({ video, scenes: timeline }, null, 2));
});
