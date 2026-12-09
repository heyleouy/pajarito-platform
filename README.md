# pajarito platform

> _Me lo contó un pajarito._

A private, invitation-only network where real-estate professionals in Uruguay publish what their clients are looking for — without revealing who the client is — and connect with the professional who has it. Contact details are exchanged only after **both** sides accept.

This repository holds the responsive web app, the backend (Supabase: Postgres schema, RLS and RPCs) and the shared TypeScript domain package. Status: **local MVP, verified; private pilot pending approval** ([docs/PROGRESS.md](docs/PROGRESS.md)).

## Repositories

| Repo                       | Purpose                                                                      |
| -------------------------- | ---------------------------------------------------------------------------- |
| `pajarito-platform` (this) | `apps/web` (Astro SSR), `supabase/`, `packages/domain`                       |
| `pajarito-design-system`   | Tokens, CSS components, app shell, showcase — expected as a sibling checkout |
| `pajarito-brand-kit`       | Logos and brand assets — sibling checkout                                    |
| `pajarito-mobile`          | Native app plan (Phase 07, gated)                                            |

## Quick start (local only)

Requirements: Node ≥ 22, pnpm 10, Docker, Supabase CLI, `psql`.

```sh
# sibling checkouts: ../pajarito-design-system and ../pajarito-brand-kit
(cd ../pajarito-design-system && pnpm install)
pnpm install
pnpm db:start                 # local Supabase (API 55421, DB 55422, Mailpit 55424)
./scripts/env-local.sh        # writes .env from the local stack (git-ignored)
# set SEED_SUPERADMIN_EMAIL, SEED_SUPERADMIN_PASSWORD and SEED_SUPERADMIN_NAME in .env (see .env.example)
pnpm db:reset                 # migrations + the platform super admin from .env
pnpm dev                      # builds the design system, then http://127.0.0.1:4400
```

`pnpm db:reset` creates one account: the platform super admin from `.env`. Sign in with it, create an organization in `/admin/organizations` and invite people. Invitation emails arrive in Mailpit (http://127.0.0.1:55424).

Other data sets, all fictional and local only:

- `pnpm db:reset:test` loads the fixture accounts that the integration and E2E suites use (`supabase/fixtures/test.sql`, which also documents their password). Walkthrough: [docs/DEMO-SCRIPT.md](docs/DEMO-SCRIPT.md).
- `pnpm db:seed:demo` adds an optional demo marketplace: 150 professionals in 38 organizations. Set `SEED_DEMO_PASSWORD` in `.env` first. `pnpm db:unseed:demo` removes it again and keeps everything else.
- `pnpm demo:video` records a narrated product tour (Spanish voice, generated background music) to `apps/web/demo-video/out/pajarito-demo.mp4`. It needs the app on 127.0.0.1:4400, ffmpeg and macOS `say`, and it reloads the demo data first. Edit the script in `apps/web/demo-video/narration.json`. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#seed-data).

## Checks

```sh
pnpm lint && pnpm typecheck && pnpm test   # static + unit
pnpm test:integration                      # DB security (local stack)
pnpm test:e2e                              # production build + Chromium
pnpm test:screenshots                      # visual matrix → apps/web/visual-qa
```

See [docs/TESTING.md](docs/TESTING.md) and the latest [docs/QA-REPORT.md](docs/QA-REPORT.md).

## Documentation

Product: [PRODUCT-BRIEF](docs/PRODUCT-BRIEF.md) · [PRD](docs/PRD.md) · [MVP-SCOPE](docs/MVP-SCOPE.md) · [BUSINESS-RULES](docs/BUSINESS-RULES.md) · [PRODUCT-DESIGN](docs/PRODUCT-DESIGN.md) · [ROADMAP](docs/ROADMAP.md) · [OPEN-QUESTIONS](docs/OPEN-QUESTIONS.md)
Engineering: [ARCHITECTURE](docs/ARCHITECTURE.md) · [DATA-MODEL](docs/DATA-MODEL.md) · [DECISIONS](docs/DECISIONS.md) · [SECURITY](docs/SECURITY.md) · [DEPLOYMENT](docs/DEPLOYMENT.md)
Quality: [TESTING](docs/TESTING.md) · [QA-REPORT](docs/QA-REPORT.md) · [VISUAL-QA](docs/VISUAL-QA.md) · [ACCESSIBILITY](docs/ACCESSIBILITY.md) · [KNOWN-LIMITATIONS](docs/KNOWN-LIMITATIONS.md) · [PERFORMANCE](docs/PERFORMANCE.md)
Process: [PROGRESS](docs/PROGRESS.md) · [PILOT-READINESS](docs/PILOT-READINESS.md) · [SOURCE-TRACEABILITY](docs/SOURCE-TRACEABILITY.md) · [ASSUMPTIONS](docs/ASSUMPTIONS.md)
