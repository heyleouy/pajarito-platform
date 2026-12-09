# Deployment

> **Deployment status.** The founder approved a demo deployment on https://pajarito.uy on 2026-12-09. The app is built for Cloudflare Workers (see [Cloudflare Workers](#cloudflare-workers)); whether the Worker is live is an operator action, not recorded in this repository. The demo is not the pilot: no pilot project exists and no real invitations have been sent. The pilot still requires explicit founder approval (Phase 06 gate, [ROADMAP.md](ROADMAP.md)).

This document covers the local environment, the Cloudflare Workers deploy of the demo, and a checklist for the pilot.

## Local environment

### Prerequisites

| Tool         | Version                                        |
| ------------ | ---------------------------------------------- |
| Node.js      | ≥ 22 (`engines` in `package.json`)             |
| pnpm         | 10.23.0 (`packageManager`)                     |
| Supabase CLI | Recent version; runs the local stack in Docker |
| Docker       | Required by the Supabase CLI                   |
| `psql`       | Used by the `pnpm db:seed*` scripts            |

Check out the sibling repositories side by side:

```
pajarito/
├─ pajarito-platform/
├─ pajarito-design-system/   (linked as @pajarito/design-system)
└─ pajarito-brand-kit/       (read by the design-system build)
```

### Steps

```sh
# 1. Design system: install (pnpm dev and pnpm build in the platform build its dist/)
cd pajarito-design-system
pnpm install

# 2. Platform
cd ../pajarito-platform
pnpm install
pnpm db:start                 # supabase start (API 55421, DB 55422, Studio 55423, Mailpit 55424)
./scripts/env-local.sh        # writes .env from `supabase status`
# 3. Set SEED_SUPERADMIN_EMAIL, SEED_SUPERADMIN_PASSWORD and SEED_SUPERADMIN_NAME in .env
pnpm db:reset                 # supabase db reset (migrations) && pnpm db:seed
pnpm dev                      # design-system build, then http://127.0.0.1:4400
```

`scripts/env-local.sh` reads `supabase status -o env` and writes `.env` with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `APP_URL=http://127.0.0.1:4400`, `MAIL_UI_URL` and `PAJARITO_ENV=local`. It keeps the existing `SEED_*`, `RESEND_*`, `MAIL_FROM` and `TRUST_PROXY` lines when it rewrites `.env`. The keys are the local stack's development keys. `.env` is git-ignored. Never point the script at a remote project.

### Seed data

Every data set is applied with `psql`, not by `supabase db reset`, because `[db.seed] enabled = false` in `config.toml` (D-008). Each script uses `DATABASE_URL` or defaults to the local database on port 55422. All accounts except the super admin are fictional.

| Command               | Loads                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:seed`        | `supabase/seed.sql` through `scripts/db-seed.sh`: only the platform super admin, from `SEED_SUPERADMIN_EMAIL`, `SEED_SUPERADMIN_PASSWORD` and `SEED_SUPERADMIN_NAME` (optional). Running it again resets the password and keeps the account a super admin.                                                                                                                                                                |
| `pnpm db:reset:test`  | `supabase db reset`, then `supabase/fixtures/test.sql`: the fixture accounts for the integration and E2E suites. CI and the Playwright global setup run it.                                                                                                                                                                                                                                                               |
| `pnpm db:seed:demo`   | `supabase/fixtures/demo.sql` through `scripts/db-seed-demo.sh`: 150 professionals (`@*.demo.test`, no phone numbers) in 38 organizations. 50 seekers publish one demand each, and 100 offerers send 150 proposals in mixed states. Needs `SEED_DEMO_PASSWORD`. Refuses non-local databases and refuses to load twice.                                                                                                     |
| `pnpm db:unseed:demo` | `supabase/fixtures/demo-remove.sql` through `scripts/db-unseed-demo.sh`: deletes only the demo data (accounts `@*.demo.test`, organizations `0d000000-…`, everything they own and their audit events). Real accounts and their data stay. Stops without changes if a real account belongs to a demo organization. Activity of real accounts on demo demands is removed with those demands. Safe to run twice. Local only. |

`scripts/gen-demo-seed.py` generates `supabase/fixtures/demo.sql` deterministically. To change the demo data, edit the generator and run `python3 scripts/gen-demo-seed.py`. Tests never load the demo data.

### Scripts (`package.json`)

| Script                      | Command                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm dev`                  | Design-system build, then `astro dev --port 4400 --host 127.0.0.1` in `apps/web`       |
| `pnpm build`                | Design-system build, then `astro build`                                                |
| `pnpm preview`              | `wrangler dev` on the built Worker (`HOST`, `PORT`, `APP_URL` env; reads `../../.env`) |
| `pnpm run deploy`           | Build, `.env` bundle guard, `wrangler deploy` in `apps/web` (operator only)            |
| `pnpm db:start` / `db:stop` | `supabase start` / `supabase stop`                                                     |
| `pnpm db:reset`             | `supabase db reset && pnpm db:seed`                                                    |
| `pnpm db:seed`              | `./scripts/db-seed.sh` (super admin from `.env`)                                       |
| `pnpm db:reset:test`        | `supabase db reset && pnpm db:seed:test` (`psql` with `supabase/fixtures/test.sql`)    |
| `pnpm db:seed:demo`         | `bash scripts/db-seed-demo.sh` (optional demo data, local only)                        |
| `pnpm db:unseed:demo`       | `bash scripts/db-unseed-demo.sh` (removes only the demo data, local only)              |
| `pnpm typecheck`            | `pnpm -r typecheck` (`astro check`, `tsc --noEmit`)                                    |
| `pnpm lint`                 | `eslint . && prettier --check .`                                                       |
| `pnpm format`               | `prettier --write .`                                                                   |
| `pnpm test`                 | Domain unit tests (Vitest)                                                             |
| `pnpm test:integration`     | Vitest against the local database                                                      |
| `pnpm test:e2e`             | Playwright (resets and re-seeds the local DB first unless `E2E_SKIP_RESET=1`)          |
| `pnpm test:screenshots`     | Playwright visual QA matrix (`SCREENSHOTS=1 E2E_SKIP_RESET=1`)                         |
| `pnpm check`                | typecheck → lint → test → build                                                        |

ESLint (`eslint.config.js`) and Prettier (`.prettierrc.json`) are configured; CI is defined in `.github/workflows/ci.yml` (not yet run on GitHub).

### Environment variables

All variables are read on the server only (`apps/web/src/lib/env.ts` validates them at startup and logs names, never values).

| Name                        | Required        | Purpose                                                                                                                          |
| --------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`              | Yes             | Supabase API URL                                                                                                                 |
| `SUPABASE_ANON_KEY`         | Yes             | Anon / publishable key for per-user requests                                                                                     |
| `SUPABASE_SERVICE_ROLE_KEY` | For invitations | Used only to create auth users when an invitation is accepted                                                                    |
| `DATABASE_URL`              | Scripts only    | Seed and tests                                                                                                                   |
| `APP_URL`                   | Yes             | Canonical origin; used for CSRF checks, invitation links and recovery redirects                                                  |
| `MAIL_UI_URL`               | No              | Local Mailpit. Receives invitation emails when `RESEND_API_KEY` is unset, and is linked from the recovery page (local mode only) |
| `RESEND_API_KEY`            | Pilot           | Resend API key. When set, invitation emails go through Resend                                                                    |
| `MAIL_FROM`                 | Pilot           | Sender of invitation emails, for example `pajarito <no-reply@your-domain>`. Default `pajarito <no-reply@pajarito.local>`         |
| `TRUST_PROXY`               | No              | `1` only behind a reverse proxy that appends the client IP to `X-Forwarded-For`. Default `0`                                     |
| `SEED_SUPERADMIN_*`         | Scripts only    | `EMAIL`, `PASSWORD` and `NAME` of the super admin that `pnpm db:seed` creates                                                    |
| `SEED_DEMO_PASSWORD`        | Scripts only    | Password for every account that `pnpm db:seed:demo` creates                                                                      |
| `PAJARITO_ENV`              | No              | `local` (default), `pilot`, `production`. Non-local enables `Secure` cookies and HSTS and hides local-only notes                 |

`lib/env.ts` merges `process.env` and, on Workers, the Cloudflare env binding (`cloudflare:workers`), then validates the result with zod. On Node (tests, `astro dev`) the binding module does not exist and is skipped. `astro dev` loads the root `.env` into `process.env` in `apps/web/astro.config.mjs`. `lib/env.ts` never reads `import.meta.env`, so `astro build` cannot inline `.env` values into the Worker. `pnpm run deploy` runs `scripts/assert-no-inlined-env.mjs` after the build and stops if any `.env` value appears under `dist/`. Outside `PAJARITO_ENV=local`, a missing `APP_URL` is a startup error.

## Cloudflare Workers

`apps/web` uses `@astrojs/cloudflare` (the 12.x line, which supports Astro 5). `pnpm build` writes the Worker to `apps/web/dist/_worker.js/` and the static assets to `apps/web/dist/`. `apps/web/wrangler.jsonc` names the Worker `pajarito`, enables `nodejs_compat` and observability, serves `dist/` through Workers static assets, and routes the custom domains `pajarito.uy` and `www.pajarito.uy`. Secrets are not in that file.

Deploy, run from `apps/web` by the operator (needs `wrangler login` on the account that owns the `pajarito.uy` zone):

```sh
cd apps/web
pnpm build                       # builds the design system, then the Worker
node scripts/assert-no-inlined-env.mjs   # fails if a local .env value is in dist/
pnpm exec wrangler deploy --dry-run   # optional: checks bundling only
# First deploy: create the Worker before setting secrets
pnpm exec wrangler deploy
# Set each secret (prompts for the value; never put it on the command line)
for name in SUPABASE_URL SUPABASE_ANON_KEY SUPABASE_SERVICE_ROLE_KEY APP_URL MAIL_FROM RESEND_API_KEY PAJARITO_ENV; do
  pnpm exec wrangler secret put "$name"
done
```

Values for the demo: `APP_URL=https://pajarito.uy`, `PAJARITO_ENV=pilot` (non-local enables `Secure` cookies and HSTS), `MAIL_FROM` a sender on a domain verified in Resend. Leave `MAIL_UI_URL`, `TRUST_PROXY`, `DATABASE_URL` and `SEED_*` unset: the first is local-only, and the client address comes from Cloudflare. `wrangler secret put` deploys a new version at once, so the app returns 500 until the required three Supabase variables and `APP_URL` exist. To stage them without a rollout, use `wrangler versions secret put`.

Custom domains: `custom_domain: true` makes `wrangler deploy` create the DNS records and certificates for `pajarito.uy` and `www.pajarito.uy`. The zone must be on the same Cloudflare account, and no existing DNS record may use either hostname, or the deploy fails. Add `https://pajarito.uy/auth/callback` to the Supabase Auth redirect URLs and set the Supabase Site URL to `https://pajarito.uy`.

`pnpm run deploy` runs the build, the guard and `wrangler deploy` in one step. Plain `pnpm deploy` is pnpm's own workspace command and does not run the script.

Limits: the free plan allows 3 MiB compressed per Worker (the build is about 0.45 MiB gzip). The in-memory throttle in `lib/http.ts` is per isolate, so on Workers it is a best-effort brake, not a global limit.

Local run of the built Worker: `PORT=4412 pnpm preview` serves it with `wrangler dev` against the local stack, reading `.env`.

## Production checklist (future)

Not executed. Use this when the founders authorize Phase 06.

### Accounts and infrastructure

- [ ] Founder authorization recorded (scope, budget, data policy).
- [ ] Dedicated Supabase project for the pilot in `sa-east-1` (never reuse local keys; no production data in development).
- [x] Hosting on Cloudflare Workers: `apps/web` uses the Cloudflare adapter (see [Cloudflare Workers](#cloudflare-workers)).
- [ ] Resend account with a verified sending domain.
- [ ] Domain and TLS. Set `APP_URL` to the public HTTPS origin.

The owner provides the domain, the Cloudflare account (`wrangler login`), the Supabase project (`supabase login`), the Resend API key, the sender address and a decision on repository visibility.

### Database

- [ ] Apply migrations with the Supabase CLI (`supabase db push` against the linked project). Never load `supabase/fixtures/test.sql` or `supabase/fixtures/demo.sql` in pilot or production: they create fictional accounts with a shared password.
- [ ] Create the first super admin: run `pnpm db:seed` with `DATABASE_URL` set to the hosted database and the `SEED_SUPERADMIN_*` values in the environment. `supabase/seed.sql` creates only that account. Then create organizations and invite people from `/admin/organizations`.
- [ ] Mirror `supabase/config.toml` auth settings in the hosted project: signup disabled, anonymous sign-in disabled, password policy (≥ 10, lower/upper/digits), refresh-token rotation, redirect URL `<APP_URL>/auth/callback`.
- [ ] Point Supabase Auth custom SMTP at Resend. Supabase Auth sends the login codes and password-reset emails (local uses Mailpit).
- [ ] Upload `supabase/templates/magic_link.html` as the hosted project's magic link template. It carries the 6-digit login code.
- [ ] Enable point-in-time recovery / backups.

### Application

- [ ] Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_URL`, `RESEND_API_KEY`, `MAIL_FROM` and `PAJARITO_ENV=pilot` as secrets in the host. Never commit them.
- [ ] `pnpm check` and the integration and E2E suites pass against a local stack built from the same commit.
- [ ] Check out `pajarito-design-system` and `pajarito-brand-kit` next to the platform. `pnpm build` builds the design system first.
- [ ] Replace the in-memory throttle (`lib/http.ts`) with a shared store if running more than one instance.
- [ ] Behind a reverse proxy, set `TRUST_PROXY=1`. The throttle then uses the **last** `X-Forwarded-For` entry, which the proxy appends. Without it, the socket address is used.
- [ ] Health check: `GET /api/health` returns `{"status":"ok"}` (200) or `degraded` (503).
- [ ] Confirm security headers in production mode (strict CSP without `unsafe-inline`, HSTS).
- [ ] Error logging that excludes request bodies (demand and proposal text) and cookies.

### Privacy and operations

- [ ] Review [SECURITY.md](SECURITY.md) residual risks and [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md) with the founders.
- [ ] Privacy notice and terms for participants (not drafted).
- [ ] Feedback channel for pilot users.
- [ ] Incident contact and process for privacy reports.

### Rollback

- Keep the previous build artifact; redeploy it to roll back the web app.
- Migrations are forward-only. Before each migration, take a database backup and keep a tested down script.
- To stop the pilot quickly: suspend accounts from `/admin/users` (blocks all RPCs for them), or take the web app offline. Suspension also removes the user's demands from discovery.
