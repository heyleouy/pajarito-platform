-- Core business rules: demands, proposals, mutual acceptance, contact exchange, notifications.
-- Every public function here is SECURITY DEFINER with an empty search_path, validates the
-- caller with app.require_active(), and raises a stable error code the app maps to i18n.
-- Unknown or unauthorized ids both raise 'not_found' so ids cannot be probed.

-- ---------- Infrastructure ----------
create function app.fail(code text) returns void
language plpgsql set search_path = ''
as $$ begin raise exception using message = code, errcode = 'P0001', hint = 'pajarito'; end $$;

create function app.require_active() returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then perform app.fail('not_authenticated'); end if;
  -- Active profile, and its organization (if any) is active too.
  if not exists (select 1 from public.professional_profiles p left join public.organizations o on o.id = p.organization_id
                 where p.user_id = v_uid and p.status = 'active' and (o.id is null or o.status = 'active')) then
    perform app.fail('account_inactive');
  end if;
  return v_uid;
end $$;

-- The organization this user administers (org_admin of their primary organization), or null.
create function app.org_admin_of(p_user uuid) returns uuid
language sql stable security definer set search_path = ''
as $$ select m.organization_id from public.organization_memberships m where m.user_id = p_user and m.is_primary and m.role = 'org_admin' $$;

-- A suspended professional's demands leave discovery and stop accepting proposals.
create function app.owner_active(p_user uuid) returns boolean
language sql stable security definer set search_path = ''
-- Same rule as require_active: an active profile whose organization (if any) is active.
as $$ select exists (select 1 from public.professional_profiles p left join public.organizations o on o.id = p.organization_id
                     where p.user_id = p_user and p.status = 'active' and (o.id is null or o.status = 'active')) $$;

create function app.require_admin() returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active();
begin
  if not exists (select 1 from public.platform_admins a where a.user_id = v_uid) then perform app.fail('forbidden'); end if;
  return v_uid;
end $$;

create function app.audit(p_actor uuid, p_action text, p_entity_type text, p_entity_id uuid, p_metadata jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = ''
as $$
  insert into public.audit_events (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor, p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb))
$$;

create function app.notify(p_user uuid, p_kind public.notification_kind, p_proposal uuid, p_demand_ref integer)
returns void language sql security definer set search_path = ''
as $$
  insert into public.notifications (user_id, kind, proposal_id, demand_ref) values (p_user, p_kind, p_proposal, p_demand_ref)
$$;

create function app.rate_limit(p_count bigint, p_max integer) returns void
language plpgsql set search_path = ''
as $$ begin if p_count >= p_max then perform app.fail('rate_limited'); end if; end $$;

create function app.check_text(p_text text, p_min integer, p_max integer) returns text
language plpgsql set search_path = ''
as $$
declare v text := nullif(btrim(p_text), '');
begin
  if v is null then
    if p_min > 0 then perform app.fail('validation'); end if;
    return null;
  end if;
  if char_length(v) < p_min or char_length(v) > p_max then perform app.fail('validation'); end if;
  if app.contains_contact_info(v) then perform app.fail('contact_info_detected'); end if;
  return v;
end $$;

-- ---------- Demands ----------
create function app.validate_demand_fields(
  p_city text, p_neighborhood text, p_budget_min numeric, p_budget_max numeric, p_currency text, p_bedrooms_min integer
) returns void language plpgsql set search_path = ''
as $$
begin
  if char_length(btrim(coalesce(p_city, ''))) < 2 or char_length(btrim(coalesce(p_neighborhood, ''))) < 2 then perform app.fail('validation'); end if;
  if p_budget_max is null or p_budget_max <= 0 or (p_budget_min is not null and (p_budget_min <= 0 or p_budget_min > p_budget_max)) then
    perform app.fail('invalid_budget');
  end if;
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then perform app.fail('validation'); end if;
  if p_bedrooms_min is not null and (p_bedrooms_min < 0 or p_bedrooms_min > 10) then perform app.fail('validation'); end if;
  if app.contains_contact_info(p_city) or app.contains_contact_info(p_neighborhood) then perform app.fail('contact_info_detected'); end if;
end $$;

create function public.create_demand(
  p_property_type public.property_type,
  p_city text,
  p_neighborhood text,
  p_budget_max numeric,
  p_budget_min numeric default null,
  p_currency text default 'USD',
  p_bedrooms_min integer default null,
  p_purpose public.demand_purpose default null,
  p_development_stage public.development_stage default null,
  p_requirements text default null,
  p_publish boolean default true,
  p_idempotency_key uuid default null
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_id uuid;
  v_ref integer;
  v_req text;
begin
  if p_idempotency_key is not null then
    select d.id into v_id from public.demands d where d.owner_id = v_uid and d.idempotency_key = p_idempotency_key;
    if v_id is not null then return v_id; end if;
  end if;
  perform app.rate_limit((select count(*) from public.demands d where d.owner_id = v_uid and d.created_at > now() - interval '1 hour'), 20);
  perform app.validate_demand_fields(p_city, p_neighborhood, p_budget_min, p_budget_max, p_currency, p_bedrooms_min);
  v_req := app.check_text(p_requirements, 0, 1000);

  insert into public.demands (owner_id, organization_id, property_type, city, neighborhood, budget_min, budget_max, currency,
    bedrooms_min, purpose, development_stage, requirements, status, published_at, idempotency_key)
  values (v_uid,
    (select m.organization_id from public.organization_memberships m where m.user_id = v_uid and m.is_primary),
    p_property_type, btrim(p_city), btrim(p_neighborhood), p_budget_min, p_budget_max, p_currency,
    p_bedrooms_min, p_purpose, p_development_stage, v_req,
    case when p_publish then 'active'::public.demand_status else 'draft'::public.demand_status end,
    case when p_publish then now() end, p_idempotency_key)
  returning id, ref into v_id, v_ref;

  perform app.audit(v_uid, case when p_publish then 'demand.published' else 'demand.drafted' end, 'demand', v_id, jsonb_build_object('ref', v_ref));
  return v_id;
end $$;

create function public.update_demand(
  p_id uuid,
  p_property_type public.property_type,
  p_city text,
  p_neighborhood text,
  p_budget_max numeric,
  p_budget_min numeric default null,
  p_currency text default 'USD',
  p_bedrooms_min integer default null,
  p_purpose public.demand_purpose default null,
  p_development_stage public.development_stage default null,
  p_requirements text default null
) returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_d public.demands;
begin
  select * into v_d from public.demands d where d.id = p_id and d.owner_id = v_uid for update;
  if not found then perform app.fail('not_found'); end if;
  if v_d.status not in ('draft', 'active') then perform app.fail('invalid_state'); end if;
  perform app.validate_demand_fields(p_city, p_neighborhood, p_budget_min, p_budget_max, p_currency, p_bedrooms_min);
  update public.demands set
    property_type = p_property_type, city = btrim(p_city), neighborhood = btrim(p_neighborhood),
    budget_min = p_budget_min, budget_max = p_budget_max, currency = p_currency, bedrooms_min = p_bedrooms_min,
    purpose = p_purpose, development_stage = p_development_stage, requirements = app.check_text(p_requirements, 0, 1000)
  where id = p_id;
  perform app.audit(v_uid, 'demand.updated', 'demand', p_id, jsonb_build_object('ref', v_d.ref));
end $$;

create function public.publish_demand(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_d public.demands;
begin
  select * into v_d from public.demands d where d.id = p_id and d.owner_id = v_uid for update;
  if not found then perform app.fail('not_found'); end if;
  if v_d.status = 'active' then return; end if;
  if v_d.status <> 'draft' then perform app.fail('invalid_state'); end if;
  update public.demands set status = 'active', published_at = now() where id = p_id;
  perform app.audit(v_uid, 'demand.published', 'demand', p_id, jsonb_build_object('ref', v_d.ref));
end $$;

-- Cancels open, unmatched proposals when a demand stops being actionable.
create function app.cancel_open_proposals(p_demand uuid, p_ref integer) returns void
language plpgsql security definer set search_path = ''
as $$
declare r record;
begin
  for r in
    update public.proposals set status = 'cancelled', closed_at = now(), updated_at = now()
    where demand_id = p_demand and status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance')
    returning id, proposer_id
  loop
    perform app.notify(r.proposer_id, 'proposal_cancelled', r.id, p_ref);
  end loop;
end $$;

create function public.close_demand(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_d public.demands;
begin
  select * into v_d from public.demands d where d.id = p_id and d.owner_id = v_uid for update;
  if not found then perform app.fail('not_found'); end if;
  if v_d.status = 'closed' then return; end if;
  if v_d.status <> 'active' then perform app.fail('invalid_state'); end if;
  update public.demands set status = 'closed', closed_at = now() where id = p_id;
  perform app.cancel_open_proposals(p_id, v_d.ref);
  perform app.audit(v_uid, 'demand.closed', 'demand', p_id, jsonb_build_object('ref', v_d.ref));
end $$;

create function public.archive_demand(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_d public.demands;
begin
  select * into v_d from public.demands d where d.id = p_id and d.owner_id = v_uid for update;
  if not found then perform app.fail('not_found'); end if;
  if v_d.status = 'archived' then return; end if;
  update public.demands set status = 'archived', archived_at = now(),
    closed_at = case when v_d.status = 'active' then now() else closed_at end
  where id = p_id;
  perform app.cancel_open_proposals(p_id, v_d.ref);
  perform app.audit(v_uid, 'demand.archived', 'demand', p_id, jsonb_build_object('ref', v_d.ref, 'from', v_d.status));
end $$;

-- ---------- Proposals: state machine ----------
-- proposal_sent --(owner: interest + comment)--> interest_confirmed
-- proposal_sent --(owner: decline + comment)--> declined
-- interest_confirmed --(first party accepts)--> awaiting_acceptance
-- awaiting_acceptance --(other party accepts)--> matched  [creates match + contact exchange atomically]
-- {sent, interest_confirmed, awaiting_acceptance} --(proposer withdraws)--> withdrawn
-- {interest_confirmed, awaiting_acceptance} --(owner declines)--> declined
-- {sent, interest_confirmed, awaiting_acceptance} --(demand closed/archived)--> cancelled

create function public.submit_proposal(p_demand_id uuid, p_message text, p_idempotency_key uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_d public.demands;
  v_id uuid;
  v_msg text;
begin
  if p_idempotency_key is null then perform app.fail('validation'); end if;
  select p.id into v_id from public.proposals p where p.proposer_id = v_uid and p.idempotency_key = p_idempotency_key;
  if v_id is not null then return v_id; end if;

  select * into v_d from public.demands d where d.id = p_demand_id and not d.moderation_hidden for share;
  if not found or v_d.status = 'draft' then perform app.fail('not_found'); end if;
  if v_d.status <> 'active' or not app.owner_active(v_d.owner_id) then perform app.fail('demand_not_active'); end if;
  if v_d.owner_id = v_uid then perform app.fail('own_demand'); end if;
  if exists (select 1 from public.proposals p where p.demand_id = p_demand_id and p.proposer_id = v_uid
             and p.status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance', 'matched')) then
    perform app.fail('duplicate_proposal');
  end if;
  perform app.rate_limit((select count(*) from public.proposals p where p.proposer_id = v_uid and p.created_at > now() - interval '1 hour'), 30);
  v_msg := app.check_text(p_message, 10, 800);

  insert into public.proposals (demand_id, proposer_id, demand_owner_id, message, idempotency_key)
  values (p_demand_id, v_uid, v_d.owner_id, v_msg, p_idempotency_key)
  returning id into v_id;

  perform app.notify(v_d.owner_id, 'proposal_received', v_id, v_d.ref);
  perform app.audit(v_uid, 'proposal.submitted', 'proposal', v_id, jsonb_build_object('demand_ref', v_d.ref));
  return v_id;
end $$;

create function public.respond_to_proposal(p_proposal_id uuid, p_kind public.response_kind, p_message text)
returns public.proposal_status language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_p public.proposals;
  v_ref integer;
  v_next public.proposal_status;
begin
  select * into v_p from public.proposals p where p.id = p_proposal_id and v_uid in (p.proposer_id, p.demand_owner_id) for update;
  if not found then perform app.fail('not_found'); end if;
  if v_p.demand_owner_id <> v_uid then perform app.fail('forbidden'); end if;
  if v_p.status <> 'proposal_sent' then perform app.fail('invalid_state'); end if;

  v_next := case p_kind when 'interest' then 'interest_confirmed'::public.proposal_status else 'declined'::public.proposal_status end;
  insert into public.proposal_responses (proposal_id, responder_id, kind, message)
  values (p_proposal_id, v_uid, p_kind, app.check_text(p_message, 2, 800));
  update public.proposals set status = v_next, updated_at = now(),
    closed_at = case when v_next = 'declined' then now() end
  where id = p_proposal_id;

  select d.ref into v_ref from public.demands d where d.id = v_p.demand_id;
  perform app.notify(v_p.proposer_id, case when v_next = 'declined' then 'proposal_declined' else 'proposal_response' end::public.notification_kind, p_proposal_id, v_ref);
  perform app.audit(v_uid, 'proposal.responded', 'proposal', p_proposal_id, jsonb_build_object('kind', p_kind, 'demand_ref', v_ref));
  return v_next;
end $$;

-- Mutual acceptance. Atomic and idempotent: the proposal row lock serializes concurrent
-- calls, acceptances are keyed (proposal, user), and matches are unique per proposal.
create function public.accept_proposal(p_proposal_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_p public.proposals;
  v_ref integer;
  v_count integer;
  v_other uuid;
  v_match uuid;
begin
  select * into v_p from public.proposals p where p.id = p_proposal_id and v_uid in (p.proposer_id, p.demand_owner_id) for update;
  if not found then perform app.fail('not_found'); end if;

  if v_p.status = 'matched' then
    select m.id into v_match from public.matches m where m.proposal_id = p_proposal_id;
    return jsonb_build_object('status', v_p.status, 'match_id', v_match);
  end if;
  if v_p.status not in ('interest_confirmed', 'awaiting_acceptance') then perform app.fail('invalid_state'); end if;

  insert into public.proposal_acceptances (proposal_id, user_id) values (p_proposal_id, v_uid) on conflict do nothing;
  select count(*) into v_count from public.proposal_acceptances a where a.proposal_id = p_proposal_id;
  select d.ref into v_ref from public.demands d where d.id = v_p.demand_id;
  v_other := case when v_uid = v_p.proposer_id then v_p.demand_owner_id else v_p.proposer_id end;

  if v_count < 2 then
    if v_p.status = 'interest_confirmed' then
      update public.proposals set status = 'awaiting_acceptance', updated_at = now() where id = p_proposal_id;
      perform app.notify(v_other, 'acceptance_requested', p_proposal_id, v_ref);
      perform app.audit(v_uid, 'proposal.accepted', 'proposal', p_proposal_id, jsonb_build_object('demand_ref', v_ref, 'step', 'first'));
    end if;
    return jsonb_build_object('status', 'awaiting_acceptance', 'match_id', null);
  end if;

  insert into public.matches (proposal_id, demand_id, owner_id, proposer_id)
  values (p_proposal_id, v_p.demand_id, v_p.demand_owner_id, v_p.proposer_id)
  on conflict (proposal_id) do nothing
  returning id into v_match;
  if v_match is null then
    select m.id into v_match from public.matches m where m.proposal_id = p_proposal_id;
  else
    insert into public.contact_exchanges (match_id) values (v_match);
    perform app.notify(v_p.proposer_id, 'connection_accepted', p_proposal_id, v_ref);
    perform app.notify(v_p.demand_owner_id, 'connection_accepted', p_proposal_id, v_ref);
    perform app.audit(v_uid, 'proposal.accepted', 'proposal', p_proposal_id, jsonb_build_object('demand_ref', v_ref, 'step', 'final'));
    perform app.audit(v_uid, 'match.created', 'match', v_match, jsonb_build_object('demand_ref', v_ref));
    perform app.audit(v_uid, 'contact.authorized', 'match', v_match, jsonb_build_object('demand_ref', v_ref));
  end if;
  update public.proposals set status = 'matched', updated_at = now(), closed_at = now() where id = p_proposal_id;
  return jsonb_build_object('status', 'matched', 'match_id', v_match);
end $$;

create function public.decline_proposal(p_proposal_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_p public.proposals; v_ref integer;
begin
  select * into v_p from public.proposals p where p.id = p_proposal_id and v_uid in (p.proposer_id, p.demand_owner_id) for update;
  if not found then perform app.fail('not_found'); end if;
  if v_p.demand_owner_id <> v_uid then perform app.fail('forbidden'); end if;
  if v_p.status = 'declined' then return; end if;
  if v_p.status not in ('interest_confirmed', 'awaiting_acceptance') then perform app.fail('invalid_state'); end if;
  update public.proposals set status = 'declined', updated_at = now(), closed_at = now() where id = p_proposal_id;
  select d.ref into v_ref from public.demands d where d.id = v_p.demand_id;
  perform app.notify(v_p.proposer_id, 'proposal_declined', p_proposal_id, v_ref);
  perform app.audit(v_uid, 'proposal.declined', 'proposal', p_proposal_id, jsonb_build_object('demand_ref', v_ref));
end $$;

create function public.withdraw_proposal(p_proposal_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_p public.proposals; v_ref integer;
begin
  select * into v_p from public.proposals p where p.id = p_proposal_id and v_uid in (p.proposer_id, p.demand_owner_id) for update;
  if not found then perform app.fail('not_found'); end if;
  if v_p.proposer_id <> v_uid then perform app.fail('forbidden'); end if;
  if v_p.status = 'withdrawn' then return; end if;
  if v_p.status not in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance') then perform app.fail('invalid_state'); end if;
  update public.proposals set status = 'withdrawn', updated_at = now(), closed_at = now() where id = p_proposal_id;
  select d.ref into v_ref from public.demands d where d.id = v_p.demand_id;
  perform app.notify(v_p.demand_owner_id, 'proposal_withdrawn', p_proposal_id, v_ref);
  perform app.audit(v_uid, 'proposal.withdrawn', 'proposal', p_proposal_id, jsonb_build_object('demand_ref', v_ref));
end $$;

-- ---------- Notifications ----------
create function public.mark_notifications_read(p_ids uuid[] default null)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_n integer;
begin
  update public.notifications set read_at = now()
  where user_id = v_uid and read_at is null and (p_ids is null or id = any (p_ids));
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- ---------- Reports ----------
create function public.report_demand(p_demand_id uuid, p_reason public.report_reason, p_details text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_id uuid; v_ref integer;
begin
  select d.ref into v_ref from public.demands d where d.id = p_demand_id and d.status in ('active', 'closed') and d.owner_id <> v_uid;
  if v_ref is null then perform app.fail('not_found'); end if;
  select r.id into v_id from public.reports r where r.demand_id = p_demand_id and r.reporter_id = v_uid and r.status = 'open';
  if v_id is not null then return v_id; end if;
  perform app.rate_limit((select count(*) from public.reports r where r.reporter_id = v_uid and r.created_at > now() - interval '1 day'), 20);
  -- Details may legitimately describe leaked contact data, so they are length-checked only and never shown publicly.
  if p_details is not null and char_length(p_details) > 500 then perform app.fail('validation'); end if;
  insert into public.reports (demand_id, reporter_id, reason, details) values (p_demand_id, v_uid, p_reason, nullif(btrim(p_details), ''))
  returning id into v_id;
  perform app.audit(v_uid, 'report.created', 'demand', p_demand_id, jsonb_build_object('ref', v_ref, 'reason', p_reason));
  return v_id;
end $$;
