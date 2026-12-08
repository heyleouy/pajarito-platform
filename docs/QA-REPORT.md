# QA report — local MVP

Date: 2026-12-04 (first run 2026-12-03). Environment: macOS, Node 22.21.1, local Supabase (Postgres 17) on ports 554xx, Chromium (Playwright). Production build (`astro build` + node adapter). **Nothing was deployed.**

## Results

| Check                                                      | Result                                                                           |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `pnpm lint` (ESLint + Prettier)                            | Pass                                                                             |
| `pnpm typecheck` (`astro check`, `tsc` strict)             | 0 errors                                                                         |
| Domain unit tests                                          | 43 / 43                                                                          |
| Design-system tests (tokens + contrast)                    | 53 / 53                                                                          |
| Integration (RLS/RPC/security + SQL↔TS parity)             | 80 / 80                                                                          |
| E2E on the production build                                | 84 / 84                                                                          |
| axe (WCAG 2.2 AA tags), 22 pages × 2 themes + detail pages | 0 violations                                                                     |
| Screenshot matrix (2026-12-03 run)                         | 416 images, 4 locales × 2 themes; sample reviewed ([VISUAL-QA.md](VISUAL-QA.md)) |
| Design-system showcase build                               | Pass; reviewed in both themes                                                    |

## Mandatory scenario

Verified both by E2E and by hand over HTTP:

- A publishes _Apartamento · Parque Miramar · USD 300.000 · 2 dormitorios · Residencia_. Publishing is idempotent (same key → same demand). Contact data in the text is blocked in the browser and in the database.
- B finds it with filters and the 24 h period, then proposes. C gets **404** on the proposal and the connection.
- A responds, then both accept. Concurrent and double acceptance produce **one** match.
- Contacts are visible only to A and B; the admin cannot read them.
- The audit log records `match.created`, `contact.authorized` and `contact.disclosed` (once per party).

## Security checks

- **IDOR:** proposals, connections and demand edits all return `not_found` to non-participants.
- **CSRF:** cross-origin POST is rejected with 403 in dev and prod (forged `Origin`, missing `Origin` with a cross-site `Sec-Fetch-Site`, foreign `Referer`).
- **Headers:** a strict nonce CSP is set, and no console or CSP errors appear on key pages. `X-Frame-Options: DENY` and `no-store` are set on authenticated pages.
- **Signup:** public signup is disabled (`signup_disabled`).
- **Invitations:** a token works once. If the invitation fails, the half-created user is deleted, so no orphan remains. The invitation email is read from Mailpit in E2E. Resending makes the old link invalid, and revoking ends the invitation.
- **Organizations:** an org admin sees and manages only their own organization. They cannot change their own row or a platform super admin. Agents and sales executives get 404 on `/app/team`. An inactive organization blocks its members and its invitations.
- **Login with a code:** the emailed code signs the user in. Asking for a code gives the same answer for an unknown email.
- **Suspension:** a suspended user is redirected to `/suspended` with 403 and every RPC is blocked. Reactivation restores access.
- **Admin area:** `/admin` returns 404 to non-admins.

## Defects found and fixed during QA (highlights)

- **Supabase email provider:** it was disabled, which also blocked password login. Fixed in `config.toml`.
- **Admin forms:** Zod rejected missing optional fields and returned 422. Fixed with the `optional()` preprocess.
- **CSRF:** a forged-origin POST closed a demand in dev, and Astro `checkOrigin` rejected legitimate posts in prod. Replaced both with the custom guard (D-007).
- **Preferences:** theme and locale were not saved, because the middleware skipped the session for `/api/preferences`.
- **i18n:** objects whose keys included `other` were treated as plurals. Detection now requires every key to be a plural form.
- **Visual defects:** V-01 to V-07 in [VISUAL-QA.md](VISUAL-QA.md).
- **Design system (2026-12-04):** table row headers (`th scope="row"`) were styled as column headers. The mobile account navigation now shows labelled chips.
- **Review step:** the preview showed "REQ-0000" before publication; the ref is now hidden until it exists.
- **Found by the documentation review, then fixed and tested:**
  - A suspended owner's demands stayed discoverable and could receive proposals.
  - `update_profile` did not screen name and city in SQL.
  - The invitation note allowed 300 characters in the form but 280 in the database.
  - The throttle trusted a client-supplied `X-Forwarded-For`.
  - Custom date ranges used the server's time zone instead of Uruguay's.
  - The Account menu had no link to Connections.
  - The slogan punctuation differed between locales.

## Not executed

- Real devices, Safari and Firefox.
- Screen-reader audit.
- Load testing.
- Any hosted or pilot environment.
- Native-speaker review of pt-BR and zh-CN.
