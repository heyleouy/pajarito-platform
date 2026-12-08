-- pajarito core schema.
-- Invariants live here as constraints; behavior lives in RPC functions (later migrations).
-- No table stores final-buyer identity. Demand and proposal text is screened for contact data.

create extension if not exists unaccent with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists app;
revoke all on schema app from public, anon, authenticated;

-- ---------- Enumerations (controlled taxonomies) ----------
create type public.professional_category as enum
  ('real_estate_agent', 'real_estate_agency', 'developer', 'construction_company', 'architect', 'investor');
create type public.organization_kind as enum
  ('agency', 'developer', 'construction_company', 'architecture_studio', 'investment_group', 'independent');
create type public.account_status as enum ('active', 'suspended');
create type public.property_type as enum
  ('apartment', 'house', 'land', 'office', 'commercial', 'building', 'other');
-- Purchase is the only confirmed operation. Rental stays out until the founders confirm it.
create type public.operation_type as enum ('purchase');
create type public.demand_purpose as enum ('residence', 'investment', 'either');
create type public.development_stage as enum ('pre_construction', 'under_construction', 'ready', 'any');
create type public.demand_status as enum ('draft', 'active', 'closed', 'archived');
create type public.proposal_status as enum
  ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance', 'matched', 'declined', 'withdrawn', 'cancelled');
create type public.response_kind as enum ('interest', 'decline');
create type public.notification_kind as enum
  ('proposal_received', 'proposal_response', 'acceptance_requested', 'connection_accepted',
   'proposal_declined', 'proposal_withdrawn', 'proposal_cancelled');
create type public.invitation_status as enum ('pending', 'accepted', 'revoked');
-- Role inside an organization. Platform super admins live in platform_admins.
create type public.org_role as enum ('org_admin', 'agent', 'sales_executive');
create type public.organization_status as enum ('active', 'inactive');
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.report_reason as enum
  ('client_personal_data', 'contact_info', 'spam', 'inappropriate', 'duplicate', 'other');
create type public.locale_code as enum ('es-UY', 'en-US', 'pt-BR', 'zh-CN');
create type public.theme_pref as enum ('system', 'dark', 'light');

-- ---------- Text helpers ----------
create function app.norm(t text) returns text
language sql immutable parallel safe set search_path = ''
as $$ select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))) $$;

-- Heuristic screen for contact data in free text. Mirrors packages/domain/src/privacy.ts.
-- It cannot guarantee detection (names, obfuscated numbers); see docs/SECURITY.md.
create function app.contains_contact_info(t text) returns boolean
language sql immutable parallel safe set search_path = ''
as $$
  select t is not null and (
       t ~* '[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}'
    or t ~* '(wa\.me|whatsapp\.com|t\.me)/'
    or t ~  '\+\s?[0-9][0-9 -]{7,}[0-9]'
    or t ~  '(^|[^0-9.,])0?9[0-9][ -]?[0-9]{3}[ -]?[0-9]{3}([^0-9.,]|$)'
    or t ~  '(^|[^0-9.,])[0-9]{8,}([^0-9.,]|$)'
  )
$$;

-- ---------- Organizations and professionals ----------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  kind public.organization_kind not null,
  city text check (char_length(city) <= 80),
  country_code char(2) not null default 'UY' check (country_code ~ '^[A-Z]{2}$'),
  status public.organization_status not null default 'active',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.professional_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 80),
  category public.professional_category not null,
  organization_id uuid references public.organizations (id) on delete set null,
  headline text check (char_length(headline) <= 140),
  city text check (char_length(city) <= 80),
  status public.account_status not null default 'active',
  locale public.locale_code not null default 'es-UY',
  theme public.theme_pref not null default 'dark',
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One primary organization per professional, with a role in it.
create table public.organization_memberships (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  role public.org_role not null default 'agent',
  is_primary boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create unique index organization_memberships_one_primary on public.organization_memberships (user_id) where is_primary;

-- Private professional contact. Never readable by others except through get_connection().
create table public.professional_contacts (
  user_id uuid primary key references public.professional_profiles (user_id) on delete cascade,
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or phone ~ '^\+?[0-9 ()-]{6,24}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+?[0-9 ()-]{6,24}$'),
  updated_at timestamptz not null default now(),
  check (coalesce(email, phone, whatsapp) is not null)
);

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  token_hash text not null unique,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 80),
  category public.professional_category not null,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  role public.org_role not null,
  note text check (char_length(note) <= 280),
  status public.invitation_status not null default 'pending',
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index invitations_one_pending_per_email on public.invitations (email) where status = 'pending';

-- ---------- Demands ----------
create sequence public.demand_ref_seq start 1001;

create table public.demands (
  id uuid primary key default gen_random_uuid(),
  ref integer not null unique default nextval('public.demand_ref_seq'),
  owner_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  operation public.operation_type not null default 'purchase',
  property_type public.property_type not null,
  country_code char(2) not null default 'UY' check (country_code ~ '^[A-Z]{2}$'),
  city text not null check (char_length(btrim(city)) between 2 and 80),
  neighborhood text not null check (char_length(btrim(neighborhood)) between 2 and 80),
  budget_min numeric(14, 2) check (budget_min is null or budget_min > 0),
  budget_max numeric(14, 2) not null check (budget_max > 0 and budget_max < 1000000000),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  bedrooms_min smallint check (bedrooms_min between 0 and 10),
  purpose public.demand_purpose,
  development_stage public.development_stage,
  requirements text check (char_length(requirements) <= 1000),
  status public.demand_status not null default 'draft',
  moderation_hidden boolean not null default false,
  moderation_reason text check (char_length(moderation_reason) <= 280),
  idempotency_key uuid,
  search_vector tsvector,
  published_at timestamptz,
  closed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (budget_min is null or budget_min <= budget_max),
  check (status = 'draft' or published_at is not null or status = 'archived'),
  check (status <> 'closed' or closed_at is not null),
  check (not app.contains_contact_info(requirements)),
  unique (owner_id, idempotency_key)
);
create index demands_discover_idx on public.demands (status, published_at desc) where not moderation_hidden;
create index demands_owner_idx on public.demands (owner_id, status, updated_at desc);
create index demands_search_idx on public.demands using gin (search_vector);
create index demands_neighborhood_idx on public.demands (app.norm(neighborhood));
create index demands_budget_idx on public.demands (budget_max, budget_min);

create function app.demand_terms(d public.demands) returns text
language sql immutable set search_path = ''
as $$
  select concat_ws(' ',
    case d.property_type
      when 'apartment' then 'apartamento apartment departamento apartamento'
      when 'house' then 'casa house'
      when 'land' then 'terreno land lote'
      when 'office' then 'oficina office'
      when 'commercial' then 'local comercial commercial'
      when 'building' then 'edificio building'
      else 'otro other' end,
    case d.purpose when 'investment' then 'inversion investment' when 'residence' then 'residencia vivienda residence' else null end,
    case d.development_stage
      when 'pre_construction' then 'pozo preventa pre-construction'
      when 'under_construction' then 'desarrollo construccion obra'
      when 'ready' then 'construido terminado estrenar ready'
      else null end)
$$;

create function app.demands_search_vector() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.search_vector :=
       setweight(to_tsvector('spanish', app.norm(new.neighborhood || ' ' || new.city)), 'A')
    || setweight(to_tsvector('spanish', app.norm(app.demand_terms(new))), 'B')
    || setweight(to_tsvector('spanish', app.norm(coalesce(new.requirements, ''))), 'C')
    || to_tsvector('simple', 'req' || new.ref::text || ' ' || new.ref::text);
  new.updated_at := now();
  return new;
end $$;
create trigger demands_search_vector before insert or update on public.demands
  for each row execute function app.demands_search_vector();

-- ---------- Private interaction ----------
create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references public.demands (id) on delete cascade,
  proposer_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  demand_owner_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 10 and 800),
  status public.proposal_status not null default 'proposal_sent',
  idempotency_key uuid not null,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (proposer_id <> demand_owner_id),
  check (not app.contains_contact_info(message)),
  unique (proposer_id, idempotency_key)
);
-- One open proposal per professional per demand.
create unique index proposals_one_open_per_demand on public.proposals (demand_id, proposer_id)
  where status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance', 'matched');
create index proposals_owner_idx on public.proposals (demand_owner_id, status, updated_at desc);
create index proposals_proposer_idx on public.proposals (proposer_id, status, updated_at desc);
create index proposals_demand_idx on public.proposals (demand_id);

create table public.proposal_responses (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references public.proposals (id) on delete cascade,
  responder_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  kind public.response_kind not null,
  message text not null check (char_length(btrim(message)) between 2 and 800),
  created_at timestamptz not null default now(),
  check (not app.contains_contact_info(message))
);

create table public.proposal_acceptances (
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  user_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (proposal_id, user_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references public.proposals (id) on delete cascade,
  demand_id uuid not null references public.demands (id) on delete cascade,
  owner_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  proposer_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  check (owner_id <> proposer_id)
);
create index matches_owner_idx on public.matches (owner_id, created_at desc);
create index matches_proposer_idx on public.matches (proposer_id, created_at desc);

create table public.contact_exchanges (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.matches (id) on delete cascade,
  authorized_at timestamptz not null default now(),
  owner_first_viewed_at timestamptz,
  proposer_first_viewed_at timestamptz
);

-- Notifications carry references only; copy is rendered from i18n, never stored.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  kind public.notification_kind not null,
  proposal_id uuid references public.proposals (id) on delete cascade,
  demand_ref integer,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  demand_id uuid not null references public.demands (id) on delete cascade,
  reporter_id uuid not null references public.professional_profiles (user_id) on delete cascade,
  reason public.report_reason not null,
  details text check (char_length(details) <= 500),
  status public.report_status not null default 'open',
  resolved_by uuid references auth.users (id) on delete set null,
  resolution_note text check (char_length(resolution_note) <= 280),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index reports_one_open_per_reporter on public.reports (demand_id, reporter_id) where status = 'open';

-- Operational audit trail. Metadata holds ids and enums only, never contact data or free text.
create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_created_idx on public.audit_events (created_at desc);
create index audit_events_action_idx on public.audit_events (action, created_at desc);
