# Progress log

| Phase                     | Status                   | Evidence                                                                                                                     |
| ------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| 01 Audit                  | Done                     | [SOURCE-TRACEABILITY.md](SOURCE-TRACEABILITY.md), [ASSUMPTIONS.md](ASSUMPTIONS.md)                                           |
| 02 Engineering foundation | Done                     | Monorepo, Supabase schema/RLS/RPCs, domain package, CI workflow (not run remotely), lint/format                              |
| 03 Design foundation      | Done                     | `pajarito-design-system` tokens + components + shell + showcase; brand kit assets used unchanged                             |
| 04 Web MVP                | Done                     | Full flow, admin, 4 locales, 2 themes, 4 navigation layouts                                                                  |
| 05 QA & hardening         | Done                     | [QA-REPORT.md](QA-REPORT.md), [VISUAL-QA.md](VISUAL-QA.md), [SECURITY.md](SECURITY.md), [ACCESSIBILITY.md](ACCESSIBILITY.md) |
| 06 Private pilot          | **Waiting for approval** | [PILOT-READINESS.md](PILOT-READINESS.md)                                                                                     |
| 07 Native mobile          | Gate — plan only         | `pajarito-mobile` README / [NATIVE-MOBILE.md](NATIVE-MOBILE.md)                                                              |
| 08 Product expansion      | Gate                     | [ROADMAP.md](ROADMAP.md)                                                                                                     |

## 2026-12-03

- Built and verified the local MVP end to end. Results are in QA-REPORT.
- Visual QA found 7 defects; all are fixed and re-shot.
- Nothing was committed, pushed or deployed.

## 2026-12-04

- Organization roles: org admin, agent and sales executive. Org admins manage their team in `/app/team`. Super admins manage organizations, users and invitations in `/admin` (D-014).
- Invitations are emailed: Resend when `RESEND_API_KEY` is set, Mailpit locally (D-015). `/invite` now asks only for name, password and the code of conduct.
- Login with a 6-digit code sent by email (D-016). Two-factor authentication is deferred.
- Seeds split: `pnpm db:seed` creates only the super admin from `.env`; test fixtures load with `pnpm db:reset:test`; an optional generated demo loads with `pnpm db:seed:demo` (D-017).
- Tests: unit 43, design system 53, integration 80, E2E 84, all passing.
- Nothing was committed, pushed or deployed.
