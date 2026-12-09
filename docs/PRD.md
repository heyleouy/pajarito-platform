# Product requirements (MVP)

Sources: `prompts/01-MASTER-MVP.md` (modules A–I), the Product Blueprint PRD (`references/product-blueprint/public/original.md` §05, FR-001…FR-024), and the discovery interview. Status reflects the code in this repository. Status values: **Done** (implemented), **Partial**, **Not implemented**. "Done" means the code exists; for verification evidence see [TESTING.md](TESTING.md) and [QA-REPORT.md](QA-REPORT.md).

## Objective

Let professionals publish structured purchase demands, discover compatible demand, exchange private proposals and connect through mutual acceptance, while the final client stays confidential.

The MVP succeeds when this loop works end to end: authenticate → profile → publish → discover → propose → respond → mutual acceptance → contact revealed → negotiation continues outside pajarito. A real estate transaction is not required.

## Functional requirements

### A — Authentication and access

| Requirement                                 | Status | Implementation                                                                                                                                                                                                                    |
| ------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login / logout                              | Done   | `pages/login.astro`, `pages/logout.ts` (POST)                                                                                                                                                                                     |
| Secure sessions                             | Done   | Supabase Auth cookies via `@supabase/ssr` (`lib/supabase.ts`): httpOnly, SameSite=Lax, Secure outside local                                                                                                                       |
| Invitation-only onboarding                  | Done   | Super admins and org admins invite by email (`lib/invitations.ts`, `lib/mail.ts`); `pages/invite.astro` accepts the invitation with name and password. Public signup is disabled (`supabase/config.toml` `enable_signup = false`) |
| Account status                              | Done   | `professional_profiles.status` (`active`/`suspended`); `app.require_active()` in every RPC; `/suspended` page                                                                                                                     |
| Password recovery                           | Done   | `/forgot-password` → email link → `/auth/confirm` (token hash, any device) → `/reset-password`                                                                                                                                    |
| Protected routes, server-side authorization | Done   | `src/middleware.ts` (page gating) + RLS and SECURITY DEFINER RPCs (data)                                                                                                                                                          |

### B — Professional profiles

| Requirement                                          | Status | Implementation                                                                                                                                                  |
| ---------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Display name, category, organization, headline, city | Done   | `professional_profiles`, `organizations`; `/app/profile`                                                                                                        |
| Private contact stored separately                    | Done   | `professional_contacts` (own-row RLS only); revealed only by `get_connection()`                                                                                 |
| Profile editing                                      | Done   | `update_profile`, `update_contact`, `update_organization` (org admin only)                                                                                      |
| Account preferences (language, appearance)           | Done   | `update_preferences`, `/app/settings`, `/api/preferences`                                                                                                       |
| Organization memberships / teams                     | Done   | Roles `org_admin`, `agent`, `sales_executive`; org admins manage their team in `/app/team`; super admins manage organizations in `/admin/organizations` (D-014) |

### C — Demand management

| Requirement                            | Status | Implementation                                                                                                                                           |
| -------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create, review, publish, save as draft | Done   | `/app/demands/new` (server-side review step), `create_demand(p_publish)`                                                                                 |
| Edit own demand (draft or active)      | Done   | `/app/demands/[id]/edit`, `update_demand`                                                                                                                |
| Close, archive                         | Done   | `close_demand`, `archive_demand` (both cancel open proposals)                                                                                            |
| Own history                            | Done   | `/app/my-demands` tabs: active, draft, history (closed), archived                                                                                        |
| Fields                                 | Done   | property type, city, neighborhood, budget min (optional) / max, currency, bedrooms min, purpose, development stage, requirements, published date, status |
| Purchase only                          | Done   | `operation_type` enum has only `purchase`. Rentals are out of scope                                                                                      |
| No buyer identity, no media uploads    | Done   | No such columns or storage (Supabase Storage disabled in `config.toml`)                                                                                  |

### D — Demand discovery

| Requirement                                                               | Status                                                                            | Implementation                                         |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Keyword search (Spanish full text, accent-insensitive, `REQ-1234` lookup) | Done                                                                              | `search_demands()`, `demands.search_vector`            |
| Filters: neighborhood, type, budget, bedrooms, purpose, stage, date       | Done                                                                              | `FilterForm.astro`, `packages/domain/src/search.ts`    |
| Historical search: 24 h, 48 h, 7 d, 30 d, custom range                    | Done                                                                              | `periodRange()`; scope `active` / `historical` / `all` |
| Sorting, pagination                                                       | Done                                                                              | recent, oldest, budget ↑/↓, relevance; 12 per page     |
| Empty / error / loading states                                            | Done (loading is server-rendered; see [SCREEN-INVENTORY.md](SCREEN-INVENTORY.md)) | `State.astro`                                          |
| Closed vs actionable distinguished                                        | Done                                                                              | Status badge, "historical" notice, dimmed card         |
| No proposals on closed/archived demands                                   | Done                                                                              | `submit_proposal` raises `demand_not_active`           |

### E — Private proposals

| Requirement                         | Status | Implementation                                                                                               |
| ----------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------ |
| Create, private visibility, details | Done   | `submit_proposal`, `get_proposal`, RLS on `proposals`                                                        |
| Received / sent lists, history      | Done   | `/app/proposals` tabs: pending, received, sent, matched, closed                                              |
| Controlled response (comment 2)     | Done   | `respond_to_proposal(interest                                                                                | decline, message)` |
| Accept, reject, withdraw            | Done   | `accept_proposal`, `decline_proposal`, `withdraw_proposal`                                                   |
| No general chat                     | Done   | Exactly one proposal message and one response message per proposal (`proposal_responses.proposal_id` unique) |
| Duplicate prevention                | Done   | Idempotency key + one open proposal per proposer per demand                                                  |

### F — Match and contact exchange

| Requirement                                      | Status | Implementation                                                                                  |
| ------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------------- |
| Explicit state machine                           | Done   | `proposal_status` enum; see [DATA-MODEL.md](DATA-MODEL.md#proposal-state-machine)               |
| Mutual consent, persisted acceptances            | Done   | `proposal_acceptances (proposal_id, user_id)`                                                   |
| Atomic, idempotent match + contact authorization | Done   | `accept_proposal()` row lock, `matches.proposal_id` unique, `contact_exchanges.match_id` unique |
| Only parties access contacts                     | Done   | `get_connection()`; first view per party audited (`contact.disclosed`)                          |

Acceptance sequence (provisional decision D-003, [DECISIONS.md](DECISIONS.md)): the owner first confirms interest with a comment; then **both** parties accept, in either order. The second acceptance creates the match.

### G — My opportunities

| Requirement                              | Status                         | Implementation                                                      |
| ---------------------------------------- | ------------------------------ | ------------------------------------------------------------------- |
| Active/historical/archived demands       | Done                           | `/app/my-demands`                                                   |
| Received/sent proposals, pending actions | Done                           | `/app/proposals`, dashboard "pending actions" (`next_actor = 'me'`) |
| Accepted connections                     | Done                           | `/app/connections`                                                  |
| Kanban                                   | Not implemented (post-MVP, P1) | —                                                                   |

### H — Notifications

| Requirement                                                                              | Status                              | Implementation                                  |
| ---------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------- |
| In-app: proposal received, response, acceptance requested, connection accepted, declined | Done                                | `notification_kind` enum, `app.notify()`        |
| Also: withdrawn, cancelled                                                               | Done                                | Added for completeness                          |
| Unread count, mark as read                                                               | Done                                | Sidebar/topbar badge, `mark_notifications_read` |
| Email / WhatsApp notifications                                                           | Not implemented (optional post-MVP) | Only Supabase Auth password-reset email exists  |

### I — Administration

| Requirement                            | Status | Implementation                                                                                                                                          |
| -------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Invite accounts                        | Done   | `admin_create_invitation`, `org_create_invitation` (only the SHA-256 hash is stored; the link is emailed, valid 14 days, single use). Resend and revoke |
| View users, activate/suspend           | Done   | `/admin/users`                                                                                                                                          |
| Review reports, moderate demands       | Done   | `/admin/moderation` (resolve/dismiss, hide/restore)                                                                                                     |
| Audit events                           | Done   | `/admin/audit`                                                                                                                                          |
| Pilot metrics                          | Done   | `/admin` (`admin_metrics`)                                                                                                                              |
| No unnecessary private data for admins | Done   | Admin RPCs return no contacts, proposal messages or responses. Admins do see login emails and demand requirements text                                  |

## Blueprint FR mapping

| FR            | Feature                        | Priority | Status                                                   |
| ------------- | ------------------------------ | -------- | -------------------------------------------------------- |
| FR-001…FR-015 | Core MVP (auth → admin)        | P0       | Done (see modules above)                                 |
| FR-016        | Smart Import from text         | P1       | Not implemented                                          |
| FR-017        | Advanced Kanban                | P1       | Not implemented                                          |
| FR-018        | Saved searches                 | P1       | Not implemented (filter URLs are shareable/bookmarkable) |
| FR-019        | Demand alerts                  | P1       | Not implemented                                          |
| FR-020        | Calendar and reminders         | P1       | Not implemented                                          |
| FR-021        | Advanced team management       | P1       | Not implemented (schema prepared)                        |
| FR-022        | Subscriptions and monetization | P2       | Not implemented                                          |
| FR-023        | Smart recommendations          | P2       | Not implemented                                          |
| FR-024        | Market intelligence            | P2       | Not implemented                                          |

## Non-functional requirements

| Area          | Implementation                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Security      | RLS on every table; no direct client writes; SECURITY DEFINER RPCs; CSP with nonces; same-origin CSRF guard. See [SECURITY.md](SECURITY.md) |
| Privacy       | No buyer identity fields; contact screening in TS and SQL; notifications store ids only                                                     |
| Performance   | Indexes for discovery, owner lists, full text, neighborhood, budget; page size 12, max 50 per RPC call                                      |
| Accessibility | WCAG 2.2 AA target. See [ACCESSIBILITY.md](ACCESSIBILITY.md)                                                                                |
| Auditability  | `audit_events` written by every state-changing RPC                                                                                          |
| i18n          | es-UY (source), en-US, pt-BR, zh-CN. See [LOCALIZATION.md](LOCALIZATION.md)                                                                 |
| Testing       | Vitest (domain), Vitest integration (local DB), Playwright. See [TESTING.md](TESTING.md)                                                    |

## Success metrics

`admin_metrics()` computes, from local data:

| Metric                                                               | Implemented                                           |
| -------------------------------------------------------------------- | ----------------------------------------------------- |
| Published demands, active demands, proposals, matches                | Yes                                                   |
| Active professionals (30 days, from audit actors)                    | Yes                                                   |
| Proposals per demand, demand response rate, proposal acceptance rate | Yes                                                   |
| Median hours to first proposal, to match                             | Yes                                                   |
| Monthly: published demands, proposals, MQC, active professionals     | Yes                                                   |
| Professional retention / weekly retention                            | **Not implemented**                                   |
| Willingness to pay                                                   | Not measurable in product (requires founder research) |

No external analytics are loaded.

## Acceptance criteria

The criteria in `prompts/01-MASTER-MVP.md` §18 apply. The mandatory scenario (§17) is encoded in `apps/web/e2e/mandatory-scenario.spec.ts`. Results of executed runs are recorded only in [QA-REPORT.md](QA-REPORT.md).
