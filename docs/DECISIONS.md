# Decisions

Architecture and product decisions made during the MVP build. Each one records the context, the decision and what would change it. Decisions marked **Provisional** are implemented, but the founder must confirm them before the private pilot. They map to [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md): D-004 → Q-01, D-003 → Q-02, D-011 → Q-03, D-010 → Q-04.

| ID    | Decision                                                                                   | Status                           |
| ----- | ------------------------------------------------------------------------------------------ | -------------------------------- |
| D-001 | Single `pajarito-platform` repo for web + backend + shared domain                          | Accepted                         |
| D-002 | Business rules live in Postgres (`SECURITY DEFINER` RPCs + RLS); the web tier is untrusted | Accepted                         |
| D-003 | Controlled interaction: proposal → one owner response → mutual acceptance → match          | Provisional — founder Q-02       |
| D-004 | Before a match, the counterpart is shown by professional category only                     | Provisional — founder Q-01       |
| D-005 | No React islands; server-rendered Astro + vanilla progressive enhancement                  | Accepted                         |
| D-006 | Strict nonce-based CSP in production                                                       | Accepted                         |
| D-007 | Own same-origin CSRF guard; Astro `checkOrigin` disabled                                   | Accepted                         |
| D-008 | Seed applied with `psql`, not the Supabase CLI seed                                        | Accepted                         |
| D-009 | Design system consumed as a local `link:` dependency                                       | Accepted (revisit before deploy) |
| D-010 | Purchases only; rentals out of MVP                                                         | Provisional — founder Q-04       |
| D-011 | Multiple matches per demand allowed                                                        | Provisional — founder Q-03       |
| D-012 | Not-found and not-authorized both return `not_found`                                       | Accepted                         |
| D-013 | Invitations are shared manually (no outbound email in this environment)                    | Superseded by D-015              |
| D-014 | Organization roles: org admin, agent, sales executive; platform super admin apart          | Accepted                         |
| D-015 | Invitations are emailed through an HTTP mail API (Resend), Mailpit locally                 | Accepted                         |
| D-016 | Quick login with an emailed code (Supabase email OTP); 2FA deferred                        | Accepted                         |
| D-017 | Seeds split: super admin only, test fixtures, optional generated demo                      | Accepted                         |

## D-001 — One platform repository

**Context.** The user offered `pajarito-app` + `pajarito-api` as an option, alongside `pajarito-platform`.
**Decision.** One repo holds `apps/web` (Astro SSR), `supabase/` (schema, RLS, RPCs, seed) and `packages/domain` (shared TypeScript types, state machine, validation, i18n). The "API" is the set of Postgres RPCs exposed by Supabase. A separate Node API would only proxy them.
**Consequence.** Schema, RPCs, domain types and tests change in one pull request, and parity tests (`apps/web/integration/parity.test.ts`) keep SQL and TypeScript in sync. A future native app reuses `packages/domain` and the same RPCs ([NATIVE-MOBILE.md](NATIVE-MOBILE.md)). `pajarito-app` and `pajarito-api` are unused and can be deleted.
**Revisit if** a public third-party API or heavy server-side jobs appear.

## D-002 — Authoritative rules in the database

Tables allow own-row `SELECT` only and grant no client writes. Every write and every cross-party read goes through a `SECURITY DEFINER` function with `search_path = ''` that calls `app.require_active()`. Atomicity (match + contact exchange), idempotency, rate limits and contact-data screening all run in SQL. As a result, a bug in the web tier cannot reveal contacts or skip a state.

## D-003 — Interaction flow (provisional)

`proposal_sent` → owner responds with interest (comment 2) → `interest_confirmed` → first acceptance → `awaiting_acceptance` → second acceptance → `matched`. The match and contact exchange are created in the same transaction, under a `FOR UPDATE` row lock. Owner decline, proposer withdrawal and demand closure are terminal. There is no free chat, which follows the brief's "two comments, no chat".

## D-004 — Pre-match identity (provisional)

The brief leaves the identity shown before acceptance open (Blueprint open question). The MVP uses the most private option: only the professional **category** ("Inmobiliaria", "Desarrolladora"…). Name, organization and contacts appear after the match, and contacts only through `get_connection()`, which audits the first view by each party (`contact.disclosed`).

## D-005 — No React islands

Prompt 01 prefers React islands. Astro's island runtime injects inline scripts, which a strict nonce CSP (D-006) would block. The interactivity needed here is small: review step, autosave, live privacy hints, dialogs, master–detail preview and copy-to-clipboard. All of it is bundled vanilla TypeScript (`apps/web/src/scripts/*`) on top of forms that work without JavaScript. `build.assetsInlineLimit = 0` keeps every script external.

## D-006 — Content Security Policy

Production: `script-src 'self' 'nonce-…'`, `frame-ancestors 'none'`, `form-action 'self'`, `object-src 'none'`. `style-src` allows `'unsafe-inline'` because components use `style=""` attributes for layout tokens. Removing it is listed in [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md). Dev mode relaxes `script-src` for Vite HMR.

## D-007 — CSRF guard

Astro's `security.checkOrigin` runs only in production builds. It also depends on host-trust settings (`security.allowedDomains`): without them it rejected legitimate same-origin posts (`Origin: http://127.0.0.1:4400` vs. internal `localhost`), and in dev it let a forged `Origin: http://evil.test` POST close a demand. `apps/web/src/middleware.ts` now rejects every non-GET/HEAD/OPTIONS request whose `Origin` (or, failing that, `Sec-Fetch-Site` / `Referer`) is not the app origin or `APP_URL`. It behaves the same in dev and prod and is covered by E2E (`authorization.spec.ts`). Session cookies are also `SameSite=Lax`.

## D-008 — Seed with psql

The Supabase CLI seed resolves the whole batch before running it, so a seed that creates helper tables and then uses them fails. Every data set is applied with `psql -v ON_ERROR_STOP=1`: `supabase/seed.sql`, `supabase/fixtures/test.sql` and `supabase/fixtures/demo.sql` (D-017). The fixture and demo files create proposals by calling the real RPCs as each user, so their data follows the same rules as live data.

## D-009 — Design system dependency

`apps/web` depends on `@pajarito/design-system` via `link:../../../pajarito-design-system` (sibling checkout). The app imports the built `dist/`, so `pnpm dev` and `pnpm build` in `apps/web` run the design-system build first (`pnpm run design-system`). Publishing it (git tag or private registry) requires pushing, which needs authorization. The CI workflow checks out the sibling repo.

## D-010 — Purchases only (provisional)

`operation_type` has a single value, `purchase`. The form states that rentals are pending confirmation. Adding `rent` is an enum + form change.

## D-011 — Multiple matches per demand (provisional)

A demand can reach several matches with different professionals. Closing a demand cancels only proposals that are still open.

## D-012 — Uniform `not_found`

RPCs return `not_found` both when a record does not exist and when the caller may not see it. This prevents probing for the existence of demands, proposals or connections (tested as IDOR cases).

## D-013 — Manual invitations (superseded)

Superseded by D-015. `admin_create_invitation` stored only a SHA-256 hash and returned the raw token once, and the admin shared the link by hand.

## D-014 — Organization roles

**Context.** The first MVP created one organization per invitation, with the invitee as its single `owner`. Agencies need to manage their own team.
**Decision.** `public.org_role` has three values: `org_admin`, `agent` and `sales_executive` (`ORG_ROLES` in `packages/domain/src/taxonomy.ts`). Agents and sales executives have the same permissions. The role only describes the person's job. An org admin uses `/app/team` to see members, change another member's role and account status, and invite people into their own organization. An org admin never changes their own role or status, never manages a platform super admin and cannot move people between organizations. Platform super admins (`platform_admins`) are a separate axis. They manage every organization and user from `/admin/organizations`, `/admin/users` and `/admin/invitations`. Organizations have a status, `active` or `inactive`. `app.require_active()` rejects members of an inactive organization with `account_inactive`, and its pending invitations stop working.
**Consequence.** Every organization check goes through `app.org_admin_of()` and `app.require_active()`. `integration/organizations.test.ts` covers the scope rules.

## D-015 — Invitations by email

**Context.** Manual link sharing (D-013) did not scale to org admins who invite their own teams.
**Decision.** `apps/web/src/lib/mail.ts` sends mail over HTTP, so it works on Node and on Cloudflare Workers. When `RESEND_API_KEY` is set it uses Resend. Otherwise, in local mode, it posts to Mailpit's send API at `MAIL_UI_URL`, and nothing leaves the machine. The link is `/invite?token=…`. It is valid for 14 days and works once. The database stores only the SHA-256 hash of the token. Resending issues a new token, so the old link stops working, and extends the expiry. If the email fails, the inviter sees the link once on the page. The link never goes into a URL, a cookie or the flash.
**Consequence.** Pilot and production need a Resend API key and a verified sender domain ([DEPLOYMENT.md](DEPLOYMENT.md)).
**Revisit if** the platform moves to a mail provider without an HTTP API.

## D-016 — Login with an emailed code

**Decision.** `/login` offers a password and a 6-digit code sent by email. The code is a Supabase email OTP. It is valid for 60 minutes, works once and never creates an account (`shouldCreateUser: false`). The page answers the same way whether or not the email has an account. Throttles: 3 code requests per email, 8 attempts per email and 20 attempts per IP, each per 15 minutes. The email template is `supabase/templates/magic_link.html`.
**Deferred.** Two-factor authentication is not implemented. The plan is Supabase MFA with TOTP.

## D-017 — Seed data sets

**Context.** A seed full of demo accounts with a shared password must never reach a hosted project.
**Decision.** There are three data sets:

- `pnpm db:seed` (`scripts/db-seed.sh`, `supabase/seed.sql`) creates only the platform super admin, from `SEED_SUPERADMIN_EMAIL`, `SEED_SUPERADMIN_PASSWORD` and `SEED_SUPERADMIN_NAME` in `.env`. `pnpm db:reset` runs `supabase db reset` and then this seed.
- `pnpm db:reset:test` loads `supabase/fixtures/test.sql`, the fictional accounts that the integration and E2E suites use. CI and the Playwright global setup run it.
- `pnpm db:seed:demo` (`scripts/db-seed-demo.sh`) loads `supabase/fixtures/demo.sql`, an optional fictional marketplace. `scripts/gen-demo-seed.py` generates the file deterministically. The script refuses non-local databases, and the SQL refuses to load twice. `pnpm db:unseed:demo` removes exactly that data, so a pilot database never needs a full reset to drop the demo. Tests never load it.

**Consequence.** The repository holds no real credentials. A hosted project gets its first account from the same seed script or from the SQL in [DEPLOYMENT.md](DEPLOYMENT.md).
