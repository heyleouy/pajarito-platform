# Security and privacy

## Threat model (summary)

| Asset                   | Threat                                  | Control                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| End client identity     | A professional writes it into free text | No identity fields exist. `app.contains_contact_info()` CHECK constraints and RPC validation block emails, phones and messaging links. Live hints in the UI. Advisory warning for possible names.                                                                                                                                                                              |
| Professional contact    | Disclosure before mutual acceptance     | Stored only in `professional_contacts` (own-row RLS). Readable by others only through `get_connection()` after a match; first view audited.                                                                                                                                                                                                                                    |
| Proposals / connections | IDOR via guessed IDs                    | Every RPC checks participation and returns `not_found` for non-participants (tested).                                                                                                                                                                                                                                                                                          |
| State integrity         | Skipped steps, double matches, races    | State machine enforced in SQL. Row locked `FOR UPDATE`. `matches.proposal_id` unique. Idempotency keys on create.                                                                                                                                                                                                                                                              |
| Accounts                | Credential stuffing, enumeration        | Throttling per IP and per email on login, login codes, reset and invitation acceptance. Generic login errors. Login-code requests and password reset answer identically for unknown emails. Login codes are Supabase email OTPs: 6 digits, valid 60 minutes, single use, and they never create accounts. Supabase password policy: ≥10 characters with upper, lower and digit. |
| Sessions                | CSRF, XSS, clickjacking                 | Same-origin guard on all unsafe methods (D-007). Strict nonce CSP (D-006). `X-Frame-Options: DENY`. httpOnly `SameSite=Lax` cookies. `Cache-Control: private, no-store` on authenticated pages.                                                                                                                                                                                |
| Admin                   | Privilege escalation                    | `platform_admins` has no client write grant. Every admin RPC calls `app.require_admin()`. `/admin` returns 404 for non-admins. Admins cannot read contacts or proposal text. A super admin cannot change their own status or super admin access.                                                                                                                               |
| Organizations           | An org admin reaching beyond their team | Org RPCs resolve the organization from the caller (`app.org_admin_of()`), never from input. `org_set_member` refuses the caller's own row and any platform super admin (`forbidden`), and `/app/team` shows those rows read-only. Invitation resend and revoke check the invitation's organization (`app.require_invitation_manager`). 50 invitations per org admin per day.   |
| Invitations             | Token theft or reuse                    | Only the SHA-256 hash is stored. Links expire after 14 days and work once. Resending replaces the token. The link goes only into the email, or is shown once to the inviter if sending fails, never into a URL, cookie or flash. `/invite` sends `Referrer-Policy: no-referrer` and `Cache-Control: no-store`.                                                                 |
| Abuse                   | Spam demands/proposals                  | DB rate limits (20 demands/h, 30 proposals/h, 20 reports/day). Reporting and moderation (hide/restore, resolve). Account suspension blocks all RPCs.                                                                                                                                                                                                                           |

## Authorization model

- RLS is enabled on every table. Clients get `SELECT` on their own rows only and have no `INSERT`/`UPDATE`/`DELETE` grants.
- Writes and cross-party reads go through `SECURITY DEFINER` functions with `search_path = ''`. Each calls `app.require_active()` (or `app.require_admin()`) and raises `app.fail(code)` with stable codes.
- `EXECUTE` is revoked from `PUBLIC`. `anon` can call only `invitation_preview`. `service_role` alone can call `complete_invitation`.
- Supabase keys are server-only environment variables (no `PUBLIC_` prefix). The browser never talks to Supabase directly.

## Personal data inventory

| Data                                        | Where                             | Who can read                                                     |
| ------------------------------------------- | --------------------------------- | ---------------------------------------------------------------- |
| Professional name, category, headline, city | `professional_profiles`           | Self; counterpart after match; admins (user list)                |
| Professional email/phone/WhatsApp           | `professional_contacts`           | Self; counterpart after match (audited)                          |
| Login email                                 | `auth.users`                      | Self; admins (user list); org admins (their own team)            |
| Proposal and response text                  | `proposals`, `proposal_responses` | The two participants only                                        |
| Notifications                               | `notifications`                   | Recipient; contain IDs and refs only, no free text               |
| Audit events                                | `audit_events`                    | Admins; metadata contains IDs and refs, no contacts or free text |

Test fixtures and the optional demo data are fictional: `.test` emails and non-dialable `+598 0000 …` numbers, or no phone numbers at all in the demo data. `supabase/seed.sql` creates only the platform super admin, with credentials read from `.env` (`SEED_SUPERADMIN_*`). The repository holds no real credentials.

## Residual risks

- Heuristic screening cannot catch obfuscated contact data ("cero nueve nueve…") or every personal name. Mitigations: warnings, reporting, moderation.
- The in-memory rate limiter on unauthenticated endpoints is per process. Use a shared store if several instances run. Client IPs come from `X-Forwarded-For` only when `TRUST_PROXY=1`, and then only from the last (proxy-appended) entry.
- Changing the password does not require the current password.
- `style-src 'unsafe-inline'` remains (D-006).
- No two-factor authentication yet. The plan is Supabase MFA with TOTP (D-016). No session listing or revocation UI.
- Invitation emails go out through Resend in pilot and production. Resend sees the invited email address, the invitee's name and the organization name.
- No automated data-retention or deletion job yet (needed before a public launch; see [KNOWN-LIMITATIONS.md](KNOWN-LIMITATIONS.md)).

## Reporting

Pilot participants report issues to the pilot team that invited them (in-app Help).
