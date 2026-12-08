# Data model

Source: `supabase/migrations/20261203000100_schema.sql`. All tables are in schema `public`, with RLS enabled. Helper functions live in schema `app` (not exposed to clients except `app.uid()` and `app.is_participant()`, which RLS policies need).

No table stores final-buyer identity. Free text in demands and proposals is screened for contact data by a `CHECK` constraint.

## Entity relationships

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFESSIONAL_PROFILES : "user_id"
    AUTH_USERS ||--o| PLATFORM_ADMINS : "user_id"
    ORGANIZATIONS ||--o{ PROFESSIONAL_PROFILES : "organization_id"
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : ""
    PROFESSIONAL_PROFILES ||--o{ ORGANIZATION_MEMBERSHIPS : ""
    PROFESSIONAL_PROFILES ||--o| PROFESSIONAL_CONTACTS : "private"
    AUTH_USERS ||--o{ INVITATIONS : "invited_by / accepted_user_id"
    ORGANIZATIONS ||--o{ INVITATIONS : "organization_id"
    PROFESSIONAL_PROFILES ||--o{ DEMANDS : "owner_id"
    ORGANIZATIONS ||--o{ DEMANDS : "organization_id"
    DEMANDS ||--o{ PROPOSALS : "demand_id"
    PROFESSIONAL_PROFILES ||--o{ PROPOSALS : "proposer_id / demand_owner_id"
    PROPOSALS ||--o| PROPOSAL_RESPONSES : "one response"
    PROPOSALS ||--o{ PROPOSAL_ACCEPTANCES : "max 2"
    PROPOSALS ||--o| MATCHES : "unique proposal_id"
    DEMANDS ||--o{ MATCHES : "demand_id"
    MATCHES ||--|| CONTACT_EXCHANGES : "unique match_id"
    PROFESSIONAL_PROFILES ||--o{ NOTIFICATIONS : "user_id"
    PROPOSALS ||--o{ NOTIFICATIONS : "proposal_id"
    DEMANDS ||--o{ REPORTS : "demand_id"
    PROFESSIONAL_PROFILES ||--o{ REPORTS : "reporter_id"
    AUDIT_EVENTS }o--|| AUTH_USERS : "actor_id (no FK)"
```

## Tables

### `organizations`

| Column                     | Type                           | Notes                                                                                                                                                 |
| -------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | uuid PK                        |                                                                                                                                                       |
| `name`                     | text                           | 2–120 chars                                                                                                                                           |
| `kind`                     | `organization_kind`            |                                                                                                                                                       |
| `city`                     | text                           | ≤ 80                                                                                                                                                  |
| `country_code`             | char(2)                        | default `UY`, `^[A-Z]{2}$`                                                                                                                            |
| `status`                   | `organization_status`          | default `active`. Members of an `inactive` organization fail `app.require_active()` with `account_inactive`, and its pending invitations stop working |
| `created_by`               | uuid → `auth.users` (set null) |                                                                                                                                                       |
| `created_at`, `updated_at` | timestamptz                    |                                                                                                                                                       |

### `professional_profiles` (public professional identity)

| Column                                     | Type                              | Notes            |
| ------------------------------------------ | --------------------------------- | ---------------- |
| `user_id`                                  | uuid PK → `auth.users` (cascade)  |                  |
| `display_name`                             | text                              | 2–80 chars       |
| `category`                                 | `professional_category`           |                  |
| `organization_id`                          | uuid → `organizations` (set null) |                  |
| `headline`                                 | text                              | ≤ 140            |
| `city`                                     | text                              | ≤ 80             |
| `status`                                   | `account_status`                  | default `active` |
| `locale`                                   | `locale_code`                     | default `es-UY`  |
| `theme`                                    | `theme_pref`                      | default `system` |
| `last_seen_at`, `created_at`, `updated_at` | timestamptz                       |                  |

RLS: a user reads only their own row. Other professionals see only `category` (before a match) through read RPCs.

### `organization_memberships`

PK (`organization_id`, `user_id`). `role` is an `org_role`: `org_admin`, `agent` or `sales_executive`, default `agent`. `is_primary` is a boolean. Partial unique index: one primary membership per user. `complete_invitation` creates the membership with the invitation's organization and role. `app.org_admin_of()` returns the organization a user administers. Only a platform super admin moves a user to another organization (`admin_update_member`).

### `professional_contacts` (private)

| Column              | Type                        | Notes                  |
| ------------------- | --------------------------- | ---------------------- |
| `user_id`           | uuid PK → profile (cascade) |                        |
| `email`             | text                        | simple email regex     |
| `phone`, `whatsapp` | text                        | `^\+?[0-9 ()-]{6,24}$` |
| `updated_at`        | timestamptz                 |                        |

`CHECK (coalesce(email, phone, whatsapp) is not null)`: at least one channel. RLS: own row only. Others receive it only from `get_connection()` after a match.

### `platform_admins`

`user_id` PK → `auth.users`. RLS: a user can see only whether they themselves are admin.

### `invitations`

| Column                                           | Notes                                                                                                           |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `email`                                          | lowercase; partial unique index: one `pending` invitation per email                                             |
| `token_hash`                                     | SHA-256 hex of the raw token; unique. The raw token is never stored                                             |
| `display_name` (2–80), `category`, `note` (≤280) | Prefill for `/invite`; the category becomes the visible category                                                |
| `organization_id`, `role`                        | → `organizations` (cascade); `org_role` given to the new member                                                 |
| `status`                                         | `invitation_status`                                                                                             |
| `invited_by`, `accepted_user_id`                 | → `auth.users` (set null)                                                                                       |
| `expires_at`, `accepted_at`, `created_at`        | Expiry 1–60 days, default 14. `reissue_invitation` sets a new token and extends it to at least 14 days from now |

No client RLS policy: reachable only through `invitation_preview`, `complete_invitation`, `admin_create_invitation`, `org_create_invitation`, `reissue_invitation`, `revoke_invitation` and `admin_list_invitations`.

### `demands`

| Column                                                                 | Type                      | Notes                                                         |
| ---------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------- |
| `id`                                                                   | uuid PK                   |                                                               |
| `ref`                                                                  | integer unique            | from `demand_ref_seq` (starts 1001). Shown as `REQ-1001`      |
| `owner_id`                                                             | → profile (cascade)       |                                                               |
| `organization_id`                                                      | → organization (set null) | copied from the owner's primary membership                    |
| `operation`                                                            | `operation_type`          | `purchase` only                                               |
| `property_type`                                                        | `property_type`           | required                                                      |
| `country_code`                                                         | char(2)                   | default `UY`                                                  |
| `city`, `neighborhood`                                                 | text                      | 2–80 chars each                                               |
| `budget_min`                                                           | numeric(14,2)             | optional, > 0, ≤ `budget_max`                                 |
| `budget_max`                                                           | numeric(14,2)             | required, > 0, < 1e9                                          |
| `currency`                                                             | char(3)                   | default `USD`; forms offer USD and UYU                        |
| `bedrooms_min`                                                         | smallint                  | 0–10, optional (0 = studio)                                   |
| `purpose`                                                              | `demand_purpose`          | optional                                                      |
| `development_stage`                                                    | `development_stage`       | optional                                                      |
| `requirements`                                                         | text                      | ≤ 1000, `CHECK (not app.contains_contact_info(requirements))` |
| `status`                                                               | `demand_status`           | default `draft`                                               |
| `moderation_hidden`, `moderation_reason`                               |                           | admin moderation                                              |
| `idempotency_key`                                                      | uuid                      | unique per owner                                              |
| `search_vector`                                                        | tsvector                  | maintained by trigger                                         |
| `published_at`, `closed_at`, `archived_at`, `created_at`, `updated_at` | timestamptz               |                                                               |

Constraints: non-draft, non-archived demands need `published_at`; `closed` needs `closed_at`.

Indexes: discovery (`status, published_at desc` where not hidden), owner lists, GIN on `search_vector`, normalized neighborhood, budget.

Search vector (trigger `demands_search_vector`): neighborhood + city (weight A), Spanish/English synonyms for type, purpose and stage (B), requirements (C), and `req####` / `####` tokens. Text is lowercased and unaccented (`app.norm`).

### `proposals`

| Column                                     | Notes                                      |
| ------------------------------------------ | ------------------------------------------ |
| `demand_id` → demand (cascade)             |                                            |
| `proposer_id`, `demand_owner_id` → profile | `CHECK (proposer_id <> demand_owner_id)`   |
| `message`                                  | 10–800 chars, contact-info check           |
| `status`                                   | `proposal_status`, default `proposal_sent` |
| `idempotency_key`                          | required; unique per proposer              |
| `closed_at`, `created_at`, `updated_at`    |                                            |

Partial unique index `proposals_one_open_per_demand` on (`demand_id`, `proposer_id`) where status in (`proposal_sent`, `interest_confirmed`, `awaiting_acceptance`, `matched`).

### `proposal_responses`

One per proposal (`proposal_id` unique). `responder_id`, `kind` (`interest`|`decline`), `message` 2–800 chars with contact-info check.

### `proposal_acceptances`

PK (`proposal_id`, `user_id`). Persisted record of each party's acceptance.

### `matches`

`proposal_id` unique, `demand_id`, `owner_id`, `proposer_id` (`CHECK owner_id <> proposer_id`), `created_at`. Several matches per demand are allowed (one per proposal).

### `contact_exchanges`

`match_id` unique. `authorized_at`, `owner_first_viewed_at`, `proposer_first_viewed_at`.

### `notifications`

`user_id`, `kind` (`notification_kind`), `proposal_id`, `demand_ref`, `read_at`, `created_at`. No free-text or contact columns; copy is rendered from i18n.

### `reports`

`demand_id`, `reporter_id`, `reason` (`report_reason`), `details` (≤ 500, not screened, never shown to other professionals), `status`, `resolved_by`, `resolution_note` (≤ 280), `resolved_at`. Partial unique index: one open report per reporter per demand.

### `audit_events`

`id` bigint identity, `actor_id` (no FK), `action` (e.g. `proposal.accepted`), `entity_type`, `entity_id`, `metadata` jsonb (ids and enums only), `created_at`. No client policy; read via `admin_audit_events`.

## Enumerations

| Enum                    | Values                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `professional_category` | real_estate_agent, real_estate_agency, developer, construction_company, architect, investor                                                |
| `organization_kind`     | agency, developer, construction_company, architecture_studio, investment_group, independent                                                |
| `account_status`        | active, suspended                                                                                                                          |
| `org_role`              | org_admin, agent, sales_executive                                                                                                          |
| `organization_status`   | active, inactive                                                                                                                           |
| `property_type`         | apartment, house, land, office, commercial, building, other                                                                                |
| `operation_type`        | purchase                                                                                                                                   |
| `demand_purpose`        | residence, investment, either                                                                                                              |
| `development_stage`     | pre_construction, under_construction, ready, any                                                                                           |
| `demand_status`         | draft, active, closed, archived                                                                                                            |
| `proposal_status`       | proposal_sent, interest_confirmed, awaiting_acceptance, matched, declined, withdrawn, cancelled                                            |
| `response_kind`         | interest, decline                                                                                                                          |
| `notification_kind`     | proposal_received, proposal_response, acceptance_requested, connection_accepted, proposal_declined, proposal_withdrawn, proposal_cancelled |
| `invitation_status`     | pending, accepted, revoked (expiry is derived from `expires_at`)                                                                           |
| `report_status`         | open, resolved, dismissed                                                                                                                  |
| `report_reason`         | client_personal_data, contact_info, spam, inappropriate, duplicate, other                                                                  |
| `locale_code`           | es-UY, en-US, pt-BR, zh-CN                                                                                                                 |
| `theme_pref`            | system, dark, light                                                                                                                        |

Each enum is mirrored in `packages/domain/src/taxonomy.ts`; `apps/web/integration/parity.test.ts` compares them.

## Demand lifecycle

```mermaid
stateDiagram-v2
    [*] --> draft: create_demand(p_publish=false)
    [*] --> active: create_demand(p_publish=true)
    draft --> active: publish_demand
    active --> closed: close_demand
    draft --> archived: archive_demand
    active --> archived: archive_demand
    closed --> archived: archive_demand
    note right of active
      close/archive cancel open proposals.
      Admin hide (moderation_hidden) is a flag,
      not a status; it also cancels open proposals.
    end note
```

Edits (`update_demand`) are allowed in `draft` and `active` only. There is no reopen.

## Proposal state machine

Authoritative in SQL (`20261203000300_core_functions.sql`); mirrored in `packages/domain/src/proposal-machine.ts`.

```mermaid
stateDiagram-v2
    [*] --> proposal_sent: submit_proposal (proposer, comment 1)
    proposal_sent --> interest_confirmed: respond_to_proposal(interest) (owner, comment 2)
    proposal_sent --> declined: respond_to_proposal(decline) (owner, comment 2)
    interest_confirmed --> awaiting_acceptance: accept_proposal (first party, either role)
    awaiting_acceptance --> matched: accept_proposal (second party)
    interest_confirmed --> declined: decline_proposal (owner)
    awaiting_acceptance --> declined: decline_proposal (owner)
    proposal_sent --> withdrawn: withdraw_proposal (proposer)
    interest_confirmed --> withdrawn: withdraw_proposal (proposer)
    awaiting_acceptance --> withdrawn: withdraw_proposal (proposer)
    proposal_sent --> cancelled: demand closed / archived / hidden
    interest_confirmed --> cancelled: demand closed / archived / hidden
    awaiting_acceptance --> cancelled: demand closed / archived / hidden
    matched --> [*]
    declined --> [*]
    withdrawn --> [*]
    cancelled --> [*]
```

`matched` creates a `matches` row and a `contact_exchanges` row in the same transaction. Matched proposals are not affected by later demand closure.

"Who acts next" (`app.next_actor`, `nextActor()`):

| Status              | Owner sees                        | Proposer sees |
| ------------------- | --------------------------------- | ------------- |
| proposal_sent       | me                                | them          |
| interest_confirmed  | me                                | me            |
| awaiting_acceptance | me if not yet accepted, else them | same rule     |
| terminal            | none                              | none          |

## Functions

| Group            | Functions                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demands          | `create_demand`, `update_demand`, `publish_demand`, `close_demand`, `archive_demand`, `report_demand`                                                                                                                                                                                                                                                                                                                         |
| Proposals        | `submit_proposal`, `respond_to_proposal`, `accept_proposal`, `decline_proposal`, `withdraw_proposal`                                                                                                                                                                                                                                                                                                                          |
| Reads            | `search_demands`, `list_neighborhoods`, `get_demand`, `list_proposals`, `get_proposal`, `list_connections`, `get_connection`, `dashboard_summary`                                                                                                                                                                                                                                                                             |
| Account          | `update_profile`, `update_contact`, `update_preferences`, `update_organization`, `touch_last_seen`, `mark_notifications_read`                                                                                                                                                                                                                                                                                                 |
| Invitations      | `invitation_preview` (anon), `complete_invitation` (service role only), `revoke_invitation`, `reissue_invitation` (super admin, or the org admin of the invitation's organization)                                                                                                                                                                                                                                            |
| Org admin        | `org_team`, `org_set_member`, `org_create_invitation`                                                                                                                                                                                                                                                                                                                                                                         |
| Admin            | `admin_save_organization`, `admin_list_organizations`, `admin_get_organization`, `admin_list_users`, `admin_set_account_status`, `admin_update_member`, `admin_set_platform_admin`, `admin_create_invitation`, `admin_list_invitations`, `admin_list_reports`, `admin_list_demands`, `admin_set_demand_visibility`, `admin_resolve_report`, `admin_audit_events`, `admin_metrics`                                             |
| Internal (`app`) | `norm`, `contains_contact_info`, `demand_terms`, `require_active`, `require_admin`, `org_admin_of`, `owner_active`, `save_organization`, `team_json`, `create_invitation`, `invitation_mail_json`, `require_invitation_manager`, `fail`, `audit`, `notify`, `rate_limit`, `check_text`, `validate_demand_fields`, `cancel_open_proposals`, `next_actor`, `demand_visible`, `demand_json`, `uid`, `is_admin`, `is_participant` |

Rules enforced by each function: [BUSINESS-RULES.md](BUSINESS-RULES.md).
