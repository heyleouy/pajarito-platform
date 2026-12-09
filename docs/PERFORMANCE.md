# Performance: CPU time per request

pajarito runs on the Cloudflare Workers Free plan, which allows 10 ms of CPU per request. Time spent waiting for Supabase does not count. Time spent running JavaScript does: the middleware, the Supabase client, and the Astro render.

This page explains how to measure that CPU time locally and how the local numbers relate to production.

## Run the benchmark

The benchmark needs the local Supabase stack with the demo data loaded (`pnpm db:seed:demo`).

```sh
pnpm --filter @pajarito/web build
cd apps/web
node scripts/bench-cpu.mjs --label before --out /tmp/before.json
# change code, build again
node scripts/bench-cpu.mjs --label after --out /tmp/after.json
node scripts/bench-cpu.mjs --compare /tmp/before.json /tmp/after.json
```

A full run takes about 8 minutes. To iterate on one page, narrow it: `--only '^discover$' --cold 0 --first 2`.

If the super admin's local password is not `SEED_SUPERADMIN_PASSWORD`, pass it in `BENCH_ADMIN_PASSWORD`.

## What it measures

The script starts `wrangler dev` on port 4490. That runs the same bundle on workerd, the runtime Cloudflare uses in production. The script signs in as a demo user and as the super admin, finds a demand, a proposal, a connection, a user and an organization to open, and then requests 23 pages.

Each request runs under the V8 CPU profiler, through the inspector on port 9290. CPU time for a request is the sum of the profile samples that are not `(idle)`.

One correction matters. V8 samples the Worker only while it holds the isolate. While the Worker waits for Supabase there are no samples, and the first sample after the wait carries the whole wait as its time delta. The script counts such a delta (longer than 3 sampling intervals) as one interval. Without this correction `/app` reads as 38 ms instead of 3.6 ms.

Wall time is not reported. It is dominated by the round trips to Supabase.

Every sample must answer 200 with a complete HTML document, and list pages must contain their rows. The script stops at the first response that does not.

## The three numbers

| Column | What it is                                                                             | When production sees it                                                                             |
| ------ | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| warm   | The page after 10 warm-up requests, pooled over 3 isolates. V8 has optimized the code. | Busy periods only.                                                                                  |
| first  | The first visit to a page in an isolate that has already served other pages.           | Most requests today. Traffic is low, so an isolate serves few requests before Cloudflare evicts it. |
| cold   | The first request of a fresh isolate. It also runs the lazy module initialization.     | The first request after a deploy or an idle period. These are the P99 spikes.                       |

## How local numbers track production

Local numbers come from an Apple Silicon laptop. Production CPUs are slower per core, and Cloudflare's `cpuTime` also includes native runtime work that the JavaScript profile does not see.

Calibration from 9 December 2026, before the optimization round (commit `3a1c35a`, Worker version `53930820`):

|                   | Local                                        | Production (`workersInvocationsAdaptive`, 885 requests) |
| ----------------- | -------------------------------------------- | ------------------------------------------------------- |
| Typical request   | first-visit p50, median across pages: 5.6 ms | `cpuTimeP50`: 10.3 ms                                   |
| Worst common case | cold p50, median across pages: 32 ms         | `cpuTimeP99`: 49 ms                                     |

So production is about 1.8 times the local first-visit number. Treat this factor as a rough guide, not a constant. The production mix of pages is not the benchmark's mix, and the factor was fitted on one day of data.

The `process` column is a cross-check that does not use the profiler. The script replays the page 50 times and divides the CPU time of the workerd process by the number of requests. It includes HTTP parsing, sockets, the subrequests to Supabase and V8's background threads, so it is higher than the profile figure: about 1.6 ms on `/login`, and 6 to 8 ms on a signed-in page, which makes 5 subrequests. It bounds the true value from above. Use it to confirm that a win in the profile is real.

## Results of the December 2026 round

Both sides were measured back to back on the same machine, `3a1c35a` against `5cd765e`. Values are milliseconds of CPU per request.

|                               | Before | After |
| ----------------------------- | ------ | ----- |
| warm p50, median across pages | 2.9    | 1.6   |
| warm, mean of all pages       | 7.2    | 2.1   |
| first-visit p50, median       | 5.6    | 3.5   |
| first visit, mean             | 8.9    | 4.1   |
| cold p50, median              | 32.5   | 18.2  |
| `/admin/audit` warm p50       | 68.6   | 3.7   |
| `/admin/users` warm p50       | 16.2   | 3.9   |
| `/app/discover` warm p50      | 6.4    | 2.4   |

What paid, in order of effect:

1. `packages/domain/src/format.ts` builds each `Intl` formatter once per isolate. Constructing one costs about 0.1 ms, and the audit page constructed hundreds.
2. `src/worker.ts` loads the middleware and every page module while the isolate starts. Startup has its own limit of 1 second and does not count against the request. `wrangler check startup` reports about 60 ms.
3. `Icon.astro` renders each icon once per isolate and reuses the HTML. Only icons without `class` and `label` are cached, so the cached string depends on nothing but the icon name and size.
4. `lib/supabase.ts` parses the Cookie header and decodes the session once per request. `@supabase/ssr` did both on each of its 9 storage reads.
5. `keep_names: false` in `wrangler.jsonc` removes the wrapper esbuild puts around every function.
6. `groupByDay` computes each row's calendar day once.

The caches hold no per-user data: formatters are keyed by locale and options, translators by locale, icons by name and size. The session memo lives in the per-request Supabase client.

What remains: a cold request still costs about 18 ms locally, most of it the first execution of the Astro runtime and of the Supabase client. Each signed-in request makes 5 subrequests from the middleware and the layout. A prototype that removed 3 of them lowered the `process` figure from 7.4 to 5.7 ms, so merging them into one database function is the next step. It needs a migration.

## Find hot spots

```sh
node scripts/bench-cpu.mjs --only '^discover$' --cold 0 --first 3 --top 25 --top-of first --profiles /tmp/prof
```

`--top` prints the mean time per function, first by self time and then with callees. The line numbers point into `/tmp/prof/bundle.js`, the bundle as workerd ran it. The `.cpuprofile` files open in Chrome DevTools.

To check that a change did not alter the HTML, run both builds with `--dump-html DIR` and `diff -r` the two directories. The script replaces the CSP nonce with a fixed value. Relative times ("hace 3 horas") can differ between two runs.
