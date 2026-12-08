# Testing

All suites run against the **local** Supabase stack (ports 554xx). The integration and E2E helpers refuse to run when `SUPABASE_URL`/`DATABASE_URL` is not `127.0.0.1`/`localhost`.

| Suite                | Command                                 | What it covers                                                                                                                                                                                                                                                                                                       |
| -------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain unit          | `pnpm test`                             | State machine, validation (Zod), privacy screening, formatting, i18n completeness and plural typing                                                                                                                                                                                                                  |
| Design-system tokens | `pnpm test` in `pajarito-design-system` | Token build, WCAG contrast of every documented text/surface pair in both themes                                                                                                                                                                                                                                      |
| Integration (DB)     | `pnpm test:integration`                 | RLS, RPC authorization, IDOR, contact gating, atomic/idempotent match, concurrent acceptance, rate limits, suspension, invitations, audit; SQL↔TS parity (enums, privacy regex, `next_actor`). `organizations.test.ts`: roles, org admin scope, invitation lifecycle, inactive organizations, super admin management |
| E2E                  | `pnpm test:e2e`                         | Builds the production server and drives Chromium: mandatory scenario, authorization/CSRF/headers/CSP, axe accessibility, responsive navigation. `organizations.spec.ts` reads emails from Mailpit (`e2e/mailpit.ts`)                                                                                                 |
| Screenshots          | `pnpm test:screenshots`                 | Full visual matrix into `apps/web/visual-qa/` (git-ignored); curate with `scripts/curate-screenshots.sh`                                                                                                                                                                                                             |
| Static               | `pnpm typecheck && pnpm lint`           | `astro check` + `tsc` strict, ESLint, Prettier                                                                                                                                                                                                                                                                       |

## Prerequisites

```sh
pnpm db:start            # local Supabase
./scripts/env-local.sh   # writes .env from the local stack
pnpm db:reset:test       # migrations + fictional test fixtures (supabase/fixtures/test.sql)
pnpm --filter @pajarito/web exec playwright install chromium
```

E2E runs `pnpm db:reset:test` in global setup unless `E2E_SKIP_RESET=1`. Integration tests do not reset, so run `pnpm db:reset:test` before them. CI runs it too. `pnpm db:reset` loads only the super admin, which is not enough for the suites. The tests never load the demo data (`pnpm db:seed:demo`). Fixture accounts are listed in `e2e/fixtures.ts`.

## Mandatory scenario (`e2e/mandatory-scenario.spec.ts`)

1. A (Martina, agency) publishes _Apartamento · Parque Miramar · USD 300.000 · 2 dormitorios · Residencia_; contact data in requirements is rejected.
2. B (Diego, developer) finds it via filters and the 24 h period, sends a private proposal.
3. A responds with interest (comment 2); C (Sofía) gets 404 on the proposal.
4. A and B accept; exactly one match; both see each other's contacts; C and the admin cannot.
5. Audit contains `match.created`, `contact.authorized`, `contact.disclosed`.

## Organizations and email (`e2e/organizations.spec.ts`)

1. The super admin creates an organization and invites its org admin. The test reads the invitation email from Mailpit.
2. The invitee accepts with a password, lands on `/app`, opens `/app/team` and invites a teammate. The used link then shows "invalid invitation".
3. A user signs in with a code read from Mailpit. The code form gives the same answer for an unknown email, so it does not reveal which accounts exist.
4. An agent gets 404 on `/app/team`.

The accessibility spec also covers `/login?method=code`, `/app/team`, `/admin/organizations`, `/admin/organizations/[id]`, `/admin/users/[id]` and `/admin/invitations`.
