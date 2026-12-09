// Fails when a value from the root .env appears anywhere under dist/, which would mean the build
// inlined it into the Worker bundle or the static assets. Prints key names only, never values.
// A value that also appears verbatim in src/ (such as APP_URL equal to the local default in
// src/lib/env.ts) is source code, not an inlined secret, and is skipped.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
const dist = fileURLToPath(new URL('../dist', import.meta.url));
const src = fileURLToPath(new URL('../src', import.meta.url));

if (!existsSync(envFile)) {
  process.stdout.write('assert-no-inlined-env: no .env, nothing to check\n');
  process.exit(0);
}
if (!existsSync(dist)) {
  console.error('assert-no-inlined-env: dist/ is missing; run the build first');
  process.exit(1);
}

const source = [...walk(src)].map((file) => readFileSync(file, 'latin1')).join('\n');
const long = Object.entries(parseEnv(readFileSync(envFile, 'utf8'))).filter(([, v]) => v.length >= 8);
const values = long.filter(([, v]) => !source.includes(v));
const skipped = long.filter(([, v]) => source.includes(v)).map(([k]) => k);
const leaked = new Set();
for (const file of walk(dist)) {
  const text = readFileSync(file, 'latin1');
  for (const [key, value] of values) if (text.includes(value)) leaked.add(key);
}

if (leaked.size) {
  console.error(`assert-no-inlined-env: .env values found under dist/ for: ${[...leaked].sort().join(', ')}`);
  process.exit(1);
}
const note = skipped.length ? `; skipped, also in src/: ${skipped.sort().join(', ')}` : '';
process.stdout.write(`assert-no-inlined-env: clean (${values.length} values checked${note})\n`);

function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([\w.]+)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    const q = v[0];
    if ((q === '"' || q === "'") && v.endsWith(q) && v.length >= 2) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    out[m[1]] = v;
  }
  return out;
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}
