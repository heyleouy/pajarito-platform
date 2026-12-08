# Roadmap

Phases follow `prompts/03-MASTER-ORCHESTRATION.md`. Phases 01–05 cover the web MVP. Their current status is tracked in [PROGRESS.md](PROGRESS.md) and [QA-REPORT.md](QA-REPORT.md), not here.

Phases 06, 07 and 08 are **gated**. No work in them starts without explicit founder authorization. Nothing has been deployed, published, or sent to real people.

| Phase | Name                      | Gate                                      | State            |
| ----- | ------------------------- | ----------------------------------------- | ---------------- |
| 01    | Audit and consolidation   | —                                         | See PROGRESS.md  |
| 02    | Engineering foundation    | —                                         | See PROGRESS.md  |
| 03    | Design foundation         | —                                         | See PROGRESS.md  |
| 04    | Web MVP                   | —                                         | See PROGRESS.md  |
| 05    | QA and hardening          | —                                         | See QA-REPORT.md |
| 06    | Private pilot             | **Founder approval**                      | Not started      |
| 07    | Native mobile             | **Founder approval** after web validation | Plan only        |
| 08    | Product expansion (P1–P3) | **Scope approval per item**               | Not started      |

## Phase 06 — Private pilot

**Gate:** explicit founder approval for external deployment, real invitations, real data and contacting professionals.

Goal: about 10 trusted agencies run the core loop with real demands.

Preparation (can be done before the gate, locally):

- Production deployment checklist: [DEPLOYMENT.md](DEPLOYMENT.md#production-checklist-future).
- Synthetic demo: [DEMO-SCRIPT.md](DEMO-SCRIPT.md).
- Privacy controls review: [SECURITY.md](SECURITY.md).
- Rollback plan and operational checklist (in DEPLOYMENT.md).

After the gate:

- Deploy to a dedicated pilot Supabase project and host.
- Create the pilot organizations in `/admin/organizations` and invite their org admins. The platform emails each invitation, and org admins invite their own teams from `/app/team`.
- Collect feedback (channel to be defined by founders).
- Track pilot metrics on `/admin`.

Proposed pilot targets from the Blueprint §09 (proposals, not commitments): 10 invited agencies, 30+ real demands, 10+ accepted connections, 0 known privacy incidents.

Exit criteria: founders review metrics and feedback. Results must come from real participants; none are fabricated.

## Phase 07 — Native mobile

**Gate:** web MVP validated in the pilot **and** explicit founder authorization. App store publishing needs a separate authorization.

Plan: [NATIVE-MOBILE.md](NATIVE-MOBILE.md) and `pajarito-mobile/docs/NATIVE-MOBILE-PLAN.md`. React Native + Expo, no WebView wrapper, same Supabase RPCs, shared `@pajarito/domain` and design tokens.

## Phase 08 — Product expansion

**Gate:** explicit scope approval for each item. No pricing is invented and no commercial validation is claimed.

Priorities come from the Blueprint (`references/product-blueprint/public/original.md` §05 and §08). The author of the Blueprint notes that the P0/P1/P2 split is a proposal, not founder-approved.

### P1 — Product expansion

| Item                                   | Blueprint | Depends on                             | Acceptance sketch                                                                                             |
| -------------------------------------- | --------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Smart Import (WhatsApp text → demand)  | FR-016    | Demand form, privacy screening         | Extracted fields are shown for review; nothing publishes without explicit confirmation; buyer data is flagged |
| Advanced Kanban / opportunity pipeline | FR-017    | Proposal lists                         | Drag between stages without changing server-side state rules                                                  |
| Saved searches                         | FR-018    | Discover URL filters (`toQueryString`) | Saved filter re-runs the same `search_demands` call                                                           |
| Demand alerts                          | FR-019    | Saved searches, notifications          | New matching demand creates an in-app notification; optional email after approval                             |
| Calendar and follow-ups                | FR-020    | Connections                            | Reminders per connection; no external calendar without approval                                               |
| Agency workspace / team management     | FR-021    | `organization_memberships`             | Partly done: org admins invite and manage members in `/app/team` (D-014). Open: visibility rules per role     |
| Professional analytics                 | —         | `admin_metrics`                        | Per-professional view of own demands, proposals, connections                                                  |

### P2 — Commercialization

| Item                                                | Blueprint | Note                                                                   |
| --------------------------------------------------- | --------- | ---------------------------------------------------------------------- |
| Subscriptions and billing                           | FR-022    | No pricing approved. Interview mentions both sides paying; unvalidated |
| Agency and developer plans                          | —         | Needs commercial validation                                            |
| Professional verification                           | —         | Needs a verification process defined by founders                       |
| Business analytics (conversion, retention, revenue) | —         | Retention is not computed in the MVP                                   |
| Network expansion                                   | —         | Geographic and commercial                                              |

### P3 — Platform evolution

| Item                                                      | Blueprint | Note                                                           |
| --------------------------------------------------------- | --------- | -------------------------------------------------------------- |
| AI-powered matching / smart recommendations               | FR-023    | Must not expose private data to third parties without approval |
| Real estate demand intelligence, heatmaps, market reports | FR-024    | Aggregates only; protect against re-identification             |
| CRM integrations                                          | —         |                                                                |
| Workflow automation                                       | —         |                                                                |
| International expansion                                   | —         | Schema already stores `country_code` and `currency`            |
