/**
 * Regenerates supabase/templates/*.html from src/lib/mail-templates.ts and renders PNG previews of every email.
 * Run: pnpm --filter @pajarito/web mail:previews [outDir]
 * Previews load the logo from public/ instead of https://pajarito.uy, which does not serve it before deploy.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAIL_ASSET_BASE,
  MAIL_LOGO_PATH,
  renderInvitationMail,
  renderLayout,
  supabaseMails,
  supabaseTemplatePath,
  type SupabaseMailKey,
} from '../src/lib/mail-templates';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const publicDir = resolve(root, 'apps/web/public');
const outDir = resolve(process.argv[2] ?? resolve(root, 'tmp/mail-previews'));
mkdirSync(outDir, { recursive: true });

const goVars: Record<string, string> = {
  ConfirmationURL: 'https://pajarito.uy/auth/confirm?token_hash=3f9c1a7e5b2d4c8a9e0f&type=recovery&next=%2Fnew-password',
  SiteURL: 'https://pajarito.uy',
  TokenHash: '3f9c1a7e5b2d4c8a9e0f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f',
  Token: '482913',
  Email: 'valentina@sosabentancor.uy',
  NewEmail: 'valentina@sbpropiedades.uy',
  OldEmail: 'valentina@sosabentancor.uy',
  OldPhone: '+598 99 123 456',
  Phone: '+598 99 654 321',
  Provider: 'Google',
  FactorType: 'TOTP',
};
const fillGoVars = (html: string) => html.replace(/\{\{ \.(\w+) \}\}/g, (_, name: string) => goVars[name] ?? `{{ .${name} }}`);
const localLogo = (html: string) => html.replaceAll(`${MAIL_ASSET_BASE}${MAIL_LOGO_PATH}`, `file://${publicDir}${MAIL_LOGO_PATH}`);

interface Sample {
  name: string;
  html: string;
  /** Main emails get desktop and mobile in both schemes; the minor ones only desktop. */
  full: boolean;
}
const samples: Sample[] = [];

for (const locale of ['es-UY', 'en-US', 'pt-BR', 'zh-CN'] as const) {
  const { html } = renderInvitationMail(
    {
      link: `${MAIL_ASSET_BASE}/invite?token=Zk3pQx9LmN2vB7tR`,
      display_name: 'Valentina Sosa',
      role: 'agent',
      organization_name: 'Sosa Bentancor Propiedades',
      expires_at: '2026-12-23T12:00:00Z',
    },
    locale,
  );
  samples.push({ name: `invitation-${locale}`, html, full: locale === 'es-UY' });
}

for (const key of Object.keys(supabaseMails) as SupabaseMailKey[]) {
  const html = renderLayout(supabaseMails[key].layout);
  writeFileSync(resolve(root, supabaseTemplatePath(key)), html);
  samples.push({ name: `supabase-${key}`, html: fillGoVars(html), full: key === 'recovery' });
}

const browser = await chromium.launch();
for (const s of samples) {
  const file = resolve(outDir, `${s.name}.html`);
  writeFileSync(file, localLogo(s.html));
  const sizes = s.full
    ? [
        { label: '600', width: 600 },
        { label: '390', width: 390 },
      ]
    : [{ label: '600', width: 600 }];
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const size of sizes) {
      const page = await browser.newPage({ viewport: { width: size.width, height: 800 }, colorScheme });
      await page.goto(`file://${file}`);
      await page.screenshot({ path: resolve(outDir, `${s.name}-${size.label}-${colorScheme}.png`), fullPage: true });
      await page.close();
    }
  }
}
await browser.close();
process.stdout.write(`${samples.length} emails -> ${outDir}\n`);
