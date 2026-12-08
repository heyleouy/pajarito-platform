# Known limitations

## Product

- Purchases only (D-010); no rentals.
- Email goes out only for invitations, login codes and password resets. Notifications are in-app only, with no email digest or push.
- No demand expiry, no saved searches, no alerts.
- An org admin cannot move people between organizations or edit their visible category. Only a platform super admin can.
- No two-factor authentication. The plan is Supabase MFA with TOTP (D-016).
- No in-app account deletion or data export (handled by the operator during the pilot).
- `/admin` has no retention metric (weekly or monthly returning professionals), which the brief asks for.
- Designed components not used yet: splash screen, skeleton loading, switch, drawer, offline state page. Proposals and connections are shown as list rows, not cards.
- Bedroom filter: 1–3 match the demand's minimum exactly; studio (0) cannot be filtered.
- Editing and then publishing a demand is two RPC calls, not one transaction.

## Engineering

- `style-src 'unsafe-inline'` (inline `style` attributes) — D-006.
- In-memory rate limiting for login, login codes, password reset and invitation acceptance is per process. The DB-level limits, such as 50 invitations per org admin per day, are global.
- Design system is a `link:` sibling dependency (D-009); deploys need both checkouts.
- No observability stack (error tracking, metrics); only Supabase logs and the audit table.
- The unread badge in the shell can lag one navigation behind after opening a proposal from the list (notification is marked read during that render).
- Not deployed anywhere; no backups or DR configured (local only).
- The app still uses `@astrojs/node`. The Cloudflare Workers target needs the Cloudflare adapter first ([DEPLOYMENT.md](DEPLOYMENT.md)).

## Quality

- Manual screen-reader and zoom audits not done ([ACCESSIBILITY.md](ACCESSIBILITY.md)).
- Only Chromium is automated; Safari/Firefox and real devices not tested.
- pt-BR and zh-CN copy not reviewed by native speakers.
- No load or performance testing.
