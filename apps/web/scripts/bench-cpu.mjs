#!/usr/bin/env node
/**
 * CPU benchmark of the built Worker. See docs/PERFORMANCE.md for how to read the numbers.
 *
 *   pnpm --filter @pajarito/web build
 *   node scripts/bench-cpu.mjs --label base --out /tmp/base.json
 *   node scripts/bench-cpu.mjs --compare /tmp/base.json /tmp/after.json
 *
 * It starts `wrangler dev` (workerd, the production runtime) on its own port, signs in as a demo
 * user and as the super admin, and takes one V8 CPU profile per request through the inspector.
 * CPU per request = the profile samples that are not "(idle)". V8 only samples while the Worker
 * holds the isolate, so the first sample after a wait for Supabase carries the whole wait as its
 * time delta. Such a delta (more than 3 sampling intervals) is counted as one interval.
 *
 * Needs the local Supabase stack with the demo data (`pnpm db:seed:demo`) and the root .env.
 * Set BENCH_ADMIN_PASSWORD when the super admin's password differs from SEED_SUPERADMIN_PASSWORD.
 *
 * Three numbers per page:
 *   warm   steady state: the isolate has served the page many times and V8 has optimized it.
 *   first  the first visit to the page in an isolate that already served other pages. A site with
 *          little traffic sees mostly this, because isolates are evicted before they get warm.
 *   cold   the first request of a fresh isolate.
 * A fourth column, process, is a cross-check without the profiler: CPU time of the whole workerd
 * process per warm request. It is higher than warm because it includes socket and HTTP work.
 *
 * Flags: --isolates N (3) and --runs N (5): warm samples per page = isolates x runs  --warmup N (10)
 *        --cold N (fresh isolates per page, 3)
 *        --first N (fresh isolates that each visit every page once, 5)
 *        --process N (requests per page for the process column, 50; 0 skips it)
 *        --only REGEX (page names)  --top N (hottest functions per page)  --top-of warm|first|cold  --interval MICROSECONDS (100)
 *        --dump-html DIR (bodies with the nonce removed, to diff two builds)  --profiles DIR (.cpuprofile files and bundle.js, the source their line numbers point into)
 *        --user EMAIL  --port N (4490)  --inspector-port N (9290)
 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const print = (line) => process.stdout.write(`${line}\n`);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const ms = (us) => (us / 1000).toFixed(1);

if (args[0] === '--compare') {
  const [a, b] = [args[1], args[2]].map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const row = (cells) => cells.map((c, i) => (i ? String(c).padStart(15) : String(c).padEnd(22))).join('');
  print(`CPU per request in milliseconds, ${a.label} -> ${b.label}`);
  print(row(['page', 'warm p50', 'warm max', 'first p50', 'first max', 'cold p50', 'process']));
  const cell = (x, y, f) => (x && y ? `${ms(x[f])} -> ${ms(y[f])}` : '-');
  for (const pa of a.pages) {
    const pb = b.pages.find((p) => p.name === pa.name);
    if (!pb) continue;
    print(
      row([
        pa.name,
        cell(pa.warm, pb.warm, 'p50'),
        cell(pa.warm, pb.warm, 'max'),
        cell(pa.first, pb.first, 'p50'),
        cell(pa.first, pb.first, 'max'),
        cell(pa.cold, pb.cold, 'p50'),
        pa.process && pb.process ? `${ms(pa.process)} -> ${ms(pb.process)}` : '-',
      ]),
    );
  }
  for (const kind of ['warm', 'first', 'cold']) {
    const of = (r, f) => r.pages.filter((p) => p[kind]).map((p) => p[kind][f]);
    const mean = (xs) => ms(xs.reduce((x, y) => x + y, 0) / xs.length);
    print(
      `${kind}: median page p50 ${ms(median(of(a, 'p50')))} -> ${ms(median(of(b, 'p50')))}, mean of all pages ${mean(of(a, 'mean'))} -> ${mean(of(b, 'mean'))}, of which GC ${mean(of(a, 'gc'))} -> ${mean(of(b, 'gc'))}`,
    );
  }
  const proc = (r) => r.pages.filter((p) => p.process).map((p) => p.process);
  if (proc(a).length && proc(b).length) print(`process: median page ${ms(median(proc(a)))} -> ${ms(median(proc(b)))}`);
  process.exit(0);
}

const RUNS = Number(flag('runs', 5));
const ISOLATES = Number(flag('isolates', 3));
const WARMUP = Number(flag('warmup', 10));
const COLD = Number(flag('cold', 3));
const FIRST = Number(flag('first', 5));
const PROCESS = Number(flag('process', 50));
const TOP = Number(flag('top', 0));
const TOP_OF = flag('top-of', 'warm');
const INTERVAL = Number(flag('interval', 100));
const PORT = Number(flag('port', 4490));
const INSPECTOR = Number(flag('inspector-port', 9290));
const ONLY = new RegExp(flag('only', '.'));
const DUMP = flag('dump-html', null);
const PROFILES = flag('profiles', null);
const BASE = `http://127.0.0.1:${PORT}`;
const web = fileURLToPath(new URL('..', import.meta.url));

process.loadEnvFile(new URL('../../../.env', import.meta.url));
const DEMO_USER = flag('user', 'paula.barrios18@inmobiliaria-puerto-esco.demo.test');
const need = (name) => process.env[name] ?? fail(`${name} is missing in .env`);
function fail(message) {
  console.error(`bench-cpu: ${message}`);
  stopWorker();
  process.exit(1);
}

// --- wrangler dev lifecycle -------------------------------------------------------------------
let worker = null;
function stopWorker() {
  if (!worker) return;
  try {
    process.kill(-worker.pid, 'SIGKILL');
  } catch {
    // already gone
  }
  worker = null;
}
const listening = (port) =>
  new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
    s.once('connect', () => (s.destroy(), resolve(true)));
    s.once('error', () => resolve(false));
  });
/** Starts a fresh isolate. Readiness is a TCP connect, so no request warms the Worker. */
async function startWorker() {
  stopWorker();
  while ((await listening(PORT)) || (await listening(INSPECTOR))) await new Promise((r) => setTimeout(r, 50));
  worker = spawn(
    `${web}node_modules/.bin/wrangler`,
    ['dev', '--ip', '127.0.0.1', '--port', PORT, '--inspector-port', INSPECTOR, '--env-file', '../../.env', '--var', `APP_URL:${BASE}`]
      .concat(['--show-interactive-dev-session=false', '--log-level', 'warn'])
      .map(String),
    { cwd: web, detached: true, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  for (let i = 0; i < 400; i++) {
    if (
      (await listening(PORT)) &&
      (await fetch(`http://127.0.0.1:${INSPECTOR}/json`).then(
        (r) => r.ok,
        () => false,
      ))
    )
      return;
    await new Promise((r) => setTimeout(r, 50));
  }
  fail('wrangler dev did not start');
}
process.on('SIGINT', () => (stopWorker(), process.exit(130)));

// --- inspector --------------------------------------------------------------------------------
async function inspector() {
  // wrangler's inspector proxy rejects a handshake without an Origin header.
  const ws = new WebSocket(`ws://127.0.0.1:${INSPECTOR}/ws`, { headers: { Origin: 'http://localhost' } });
  const pending = new Map();
  let id = 0;
  const scripts = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Debugger.scriptParsed') scripts.push(m.params);
    pending.get(m.id)?.(m);
    pending.delete(m.id);
  };
  await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = () => reject(new Error('inspector connection failed')))));
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send('Profiler.enable');
  await send('Profiler.setSamplingInterval', { interval: INTERVAL });
  /** Source of the Worker bundle as workerd runs it: the file the profiles' line numbers point into. */
  const bundleSource = async () => {
    await send('Debugger.enable');
    const main = scripts.find((x) => x.url.endsWith('/index.js')) ?? fail('the inspector did not report the Worker bundle');
    return (await send('Debugger.getScriptSource', { scriptId: main.scriptId })).scriptSource;
  };
  return { send, bundleSource, close: () => ws.close() };
}

/** One request under the profiler. Returns microseconds by kind, plus self time per function. */
async function sample(insp, page, cookie) {
  await insp.send('Profiler.start');
  const res = await fetch(BASE + page.path, { redirect: 'manual', headers: cookie ? { cookie } : {} });
  const body = await res.text();
  // Work handed to waitUntil (touch_last_seen) is billed in production too; let it finish.
  await new Promise((r) => setTimeout(r, 25));
  const { profile } = await insp.send('Profiler.stop');
  const nodes = new Map(profile.nodes.map((n) => [n.id, n.callFrame]));
  const parent = new Map(profile.nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])));
  const label = (f) => `${f.functionName || '(anonymous)'} :${f.lineNumber + 1}`;
  const add = (map, key, dt) => map.set(key, (map.get(key) ?? 0) + dt);
  const out = { js: 0, gc: 0, program: 0, idle: 0, self: new Map(), total: new Map(), status: res.status, bytes: body.length, body, profile };
  profile.samples.forEach((nodeId, i) => {
    const f = nodes.get(nodeId);
    const dt = profile.timeDeltas[i] > 3 * INTERVAL ? INTERVAL : profile.timeDeltas[i];
    const kind = { '(idle)': 'idle', '(program)': 'program', '(garbage collector)': 'gc' }[f.functionName] ?? 'js';
    out[kind] += dt;
    if (kind === 'idle') return;
    add(out.self, label(f), dt);
    const seen = new Set();
    for (let id = nodeId; id; id = parent.get(id)) seen.add(label(nodes.get(id)));
    for (const key of seen) add(out.total, key, dt);
  });
  out.cpu = out.js + out.gc + out.program;
  if (res.status !== 200 || !/<\/html>\s*$/.test(body) || (page.expect && !page.expect.test(body))) {
    fail(`${page.name} (${page.path}) answered ${res.status} with ${body.length} bytes and failed its content check`);
  }
  return out;
}

async function signIn(email, password) {
  const res = await fetch(`${BASE}/login`, {
    method: 'POST',
    redirect: 'manual',
    headers: { origin: BASE, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ intent: 'password', email, password }),
  });
  if (res.status !== 303) fail(`sign-in failed for the ${email.endsWith('.demo.test') ? 'demo user' : 'super admin'} (status ${res.status})`);
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
}
const firstLink = async (path, cookie, pattern) => {
  const html = await fetch(BASE + path, { headers: { cookie } }).then((r) => r.text());
  return html.match(pattern)?.[1] ?? fail(`no link matching ${pattern} on ${path}; is the demo data loaded?`);
};

// --- run --------------------------------------------------------------------------------------
await startWorker();
const user = await signIn(DEMO_USER, need('SEED_DEMO_PASSWORD'));
const admin = await signIn(need('SEED_SUPERADMIN_EMAIL'), process.env.BENCH_ADMIN_PASSWORD ?? need('SEED_SUPERADMIN_PASSWORD'));
const UUID = '([0-9a-f-]{36})';
const demand = await firstLink('/app/discover', user, new RegExp(`/app/demands/${UUID}`));
const proposal = await firstLink('/app/proposals?tab=matched', user, new RegExp(`/app/proposals/${UUID}`));
const connection = await firstLink('/app/connections', user, new RegExp(`/app/connections/${UUID}`));
const adminUser = await firstLink('/admin/users', admin, new RegExp(`/admin/users/${UUID}`));
const organization = await firstLink('/admin/organizations', admin, new RegExp(`/admin/organizations/${UUID}`));

const pages = [
  { name: 'home (public)', path: '/' },
  { name: 'login', path: '/login', expect: /name="password"/ },
  { name: 'app', path: '/app', cookie: user },
  { name: 'discover', path: '/app/discover', cookie: user, expect: /pj-demand/ },
  { name: 'discover selected', path: `/app/discover?selected=${demand}`, cookie: user, expect: /pj-demand/ },
  { name: 'demand', path: `/app/demands/${demand}`, cookie: user },
  { name: 'my-demands', path: '/app/my-demands', cookie: user },
  { name: 'proposals', path: '/app/proposals', cookie: user },
  { name: 'proposals matched', path: '/app/proposals?tab=matched', cookie: user, expect: /\/app\/proposals\/[0-9a-f-]{36}/ },
  { name: 'proposal', path: `/app/proposals/${proposal}`, cookie: user },
  { name: 'connections', path: '/app/connections', cookie: user, expect: /\/app\/connections\/[0-9a-f-]{36}/ },
  { name: 'connection', path: `/app/connections/${connection}`, cookie: user },
  { name: 'notifications', path: '/app/notifications', cookie: user },
  { name: 'profile', path: '/app/profile', cookie: user },
  { name: 'settings', path: '/app/settings', cookie: user },
  { name: 'admin', path: '/admin', cookie: admin },
  { name: 'admin users', path: '/admin/users', cookie: admin, expect: /\/admin\/users\/[0-9a-f-]{36}/ },
  { name: 'admin user', path: `/admin/users/${adminUser}`, cookie: admin },
  { name: 'admin organizations', path: '/admin/organizations', cookie: admin, expect: /\/admin\/organizations\/[0-9a-f-]{36}/ },
  { name: 'admin organization', path: `/admin/organizations/${organization}`, cookie: admin },
  { name: 'admin invitations', path: '/admin/invitations', cookie: admin },
  { name: 'admin moderation', path: '/admin/moderation', cookie: admin },
  { name: 'admin audit', path: '/admin/audit', cookie: admin },
].filter((p) => ONLY.test(p.name));

const stats = (samples) => {
  const cpu = samples.map((s) => s.cpu);
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  // gc is a mean: a major collection lands on few requests, so a median would hide it.
  return {
    p50: median(cpu),
    max: Math.max(...cpu),
    min: Math.min(...cpu),
    mean: sum(cpu) / cpu.length,
    gc: sum(samples.map((s) => s.gc)) / cpu.length,
    n: cpu.length,
  };
};
const save = (dir, name, text) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name.replace(/[^\w.]+/g, '-')}`, text);
};

// Cold: the first request of a fresh isolate, which also pays lazy chunk evaluation and unoptimized code.
let insp;
const cold = new Map(pages.map((p) => [p.name, []]));
for (let i = 0; i < COLD; i++) {
  for (const p of pages) {
    await startWorker();
    insp = await inspector();
    cold.get(p.name).push(await sample(insp, p, p.cookie));
    insp.close();
  }
}

// First visit: a fresh isolate serves every page once. The start rotates; the cold request is dropped.
const first = new Map(pages.map((p) => [p.name, []]));
for (let i = 0; i < FIRST; i++) {
  await startWorker();
  insp = await inspector();
  const order = pages.map((_, k) => pages[(k + i * 5) % pages.length]);
  for (const [k, p] of order.entries()) {
    const s = await sample(insp, p, p.cookie);
    if (k > 0) first.get(p.name).push(s);
  }
  insp.close();
}

// Warm: every page warmed up, then sampled in rounds so drift hits all pages alike. Several isolates
// are pooled, because V8 does not settle on the same optimized code in every isolate.
const warm = new Map(pages.map((p) => [p.name, []]));
let bundle = null;
for (let n = 0; n < ISOLATES; n++) {
  await startWorker();
  insp = await inspector();
  for (const p of pages) for (let i = 0; i < WARMUP; i++) await sample(insp, p, p.cookie);
  for (let i = 0; i < RUNS; i++) for (const p of pages) warm.get(p.name).push(await sample(insp, p, p.cookie));
  if ((PROFILES || TOP) && n === ISOLATES - 1) bundle = await insp.bundleSource();
  insp.close();
}
if (PROFILES) save(PROFILES, 'bundle.js', bundle);

// Process: the same warm isolate without the profiler. CPU time of the workerd process per request,
// from ps. It also counts what the profile cannot see: sockets, HTTP parsing and V8's helper threads.
const processCpu = new Map();
for (const p of PROCESS && workerdCpuMs() !== null ? pages : []) {
  const start = workerdCpuMs();
  for (let i = 0; i < PROCESS; i++) await fetch(BASE + p.path, { headers: p.cookie ? { cookie: p.cookie } : {} }).then((r) => r.text());
  processCpu.set(p.name, ((workerdCpuMs() - start) / PROCESS) * 1000);
}
// esbuild marks where each module starts with a "// path" line; [line, module] in bundle order.
const modules = (bundle ?? '')
  .split('\n')
  .flatMap((text, i) => (/^\/\/ \S+\.(mjs|js|ts)$/.test(text) ? [[i + 1, text.slice(3).replace(/^.*node_modules\//, '')]] : []));
const moduleOf = (line) => modules.findLast(([start]) => start <= line)?.[1] ?? '(runtime)';

const result = { label: flag('label', 'run'), interval: INTERVAL, runs: RUNS * ISOLATES, warmup: WARMUP, pages: [] };
print(`\nCPU per request, milliseconds (${result.label}; ${RUNS * ISOLATES} warm samples, ${FIRST} first visits and ${COLD} fresh isolates per page)\n`);
print(
  `${'page'.padEnd(22)}${['bytes', 'warm p50', 'warm max', 'first p50', 'first max', 'cold p50', 'cold max', 'process'].map((h) => h.padStart(10)).join('')}`,
);
for (const p of pages) {
  const samples = warm.get(p.name);
  const firsts = first.get(p.name);
  const entry = {
    name: p.name,
    bytes: samples[0].bytes,
    warm: stats(samples),
    first: firsts.length ? stats(firsts) : null,
    cold: COLD ? stats(cold.get(p.name)) : null,
    process: processCpu.get(p.name) ?? null,
  };
  result.pages.push(entry);
  const cells = [entry.bytes, ms(entry.warm.p50), ms(entry.warm.max)];
  for (const s of [entry.first, entry.cold]) cells.push(s ? ms(s.p50) : '-', s ? ms(s.max) : '-');
  cells.push(entry.process === null ? '-' : ms(entry.process));
  print(`${p.name.padEnd(22)}${cells.map((c) => String(c).padStart(10)).join('')}`);
  if (DUMP) save(DUMP, `${p.name}.html`, samples[0].body.replace(/nonce(="|-)[0-9a-f]{32}/g, 'nonce$1N'));
  if (PROFILES) {
    save(PROFILES, `${p.name}.warm.cpuprofile`, JSON.stringify(samples[Math.floor(samples.length / 2)].profile));
    if (firsts.length) save(PROFILES, `${p.name}.first.cpuprofile`, JSON.stringify(firsts[0].profile));
    if (COLD) save(PROFILES, `${p.name}.cold.cpuprofile`, JSON.stringify(cold.get(p.name)[0].profile));
  }
  // Mean time per function over the warm samples (or the first visits with --top-of first): self, then with callees.
  for (const kind of TOP ? ['module', 'self', 'total'] : []) {
    const from = { warm: samples, first: firsts, cold: cold.get(p.name) }[TOP_OF];
    const sum = new Map();
    const group = (k) => (kind === 'module' ? moduleOf(Number(k.split(':').pop())) : k);
    for (const s of from) for (const [k, v] of s[kind === 'total' ? 'total' : 'self']) sum.set(group(k), (sum.get(group(k)) ?? 0) + v / from.length);
    print(
      `    ${{ module: 'self time by module', self: 'self time, function :line in bundle.js', total: 'time with callees, function :line in bundle.js' }[kind]} (${TOP_OF})`,
    );
    for (const [k, v] of [...sum].sort((a, b) => b[1] - a[1]).slice(0, TOP)) print(`    ${(v / 1000).toFixed(2).padStart(6)}  ${k}`);
  }
}
for (const kind of ['warm', 'first', 'cold']) {
  const of = (f) => result.pages.filter((p) => p[kind]).map((p) => p[kind][f]);
  const mean = (xs) => ms(xs.reduce((x, y) => x + y, 0) / xs.length);
  if (of('p50').length)
    print(
      `${kind === 'warm' ? '\n' : ''}${kind}: median page p50 ${ms(median(of('p50')))}, worst page p50 ${ms(Math.max(...of('p50')))}, mean of all pages ${mean(of('mean'))} (GC ${mean(of('gc'))})`,
    );
}
if (processCpu.size) print(`process, no profiler: median page ${ms(median([...processCpu.values()]))}, worst page ${ms(Math.max(...processCpu.values()))}`);

/** Total CPU of the workerd process with the inspector (the user Worker), from ps. Null when it cannot be found. */
function workerdCpuMs() {
  try {
    const rows = execFileSync('ps', ['-axo', 'pid=,cputime=,command='], { encoding: 'utf8' }).split('\n');
    const row = rows.find((r) => r.includes('workerd serve') && r.includes(`--inspector-addr`) && r.includes(web.replace(/\/apps\/web\/$/, '')) && isOurs(r));
    const [, min, sec] = row
      .trim()
      .split(/\s+/)[1]
      .match(/(\d+):([\d.]+)/);
    return (Number(min) * 60 + Number(sec)) * 1000;
  } catch {
    return null;
  }
}
function isOurs(row) {
  const pid = row.trim().split(/\s+/)[0];
  const pgid = execFileSync('ps', ['-o', 'pgid=', '-p', pid], { encoding: 'utf8' }).trim();
  return Number(pgid) === worker.pid;
}

const out = flag('out', null);
if (out) writeFileSync(out, JSON.stringify(result, null, 2));
stopWorker();
process.exit(0);
