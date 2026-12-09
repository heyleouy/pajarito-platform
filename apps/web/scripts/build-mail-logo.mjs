/**
 * Renders public/mail/logo-tile.png: the Azul brand tile (accent square, dark isotype) that emails load from
 * https://pajarito.uy/mail/logo-tile.png. Email clients do not render SVG, so a PNG is committed.
 * Run: node scripts/build-mail-logo.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../public/mail/logo-tile.png');
const ACCENT = '#82B4FF';
const ON_ACCENT = '#06142B';
// Bird path from pajarito-brand-kit isotype (viewBox 246x184), scaled to fit a 44px tile at 3x.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="132" height="132" viewBox="0 0 132 132">
<rect width="132" height="132" rx="38" fill="${ACCENT}"/>
<g transform="translate(16 30) scale(0.42)"><path d="M43 138 Q79 104 96 69 Q124 20 164 60 L196 64 L169 86 Q170 145 102 150 Z" fill="none" stroke="${ON_ACCENT}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>
</svg>`;

mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 132, height: 132 } });
await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
await page.screenshot({ path: out, omitBackground: true });
await browser.close();
process.stdout.write(`${out}\n`);
