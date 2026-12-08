-- Privacy-filtered reads. Counterparts are represented by professional category until a
-- match exists; names, organizations and contacts are only returned for matched parties
-- (decision D-004, pending founder confirmation as open question Q-01).

create function app.next_actor(p public.proposals, p_viewer uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when p.status = 'proposal_sent' then case when p_viewer = p.demand_owner_id then 'me' else 'them' end
    when p.status = 'interest_confirmed' then 'me'
    when p.status = 'awaiting_acceptance' then
      case when exists (select 1 from public.proposal_acceptances a where a.proposal_id = p.id and a.user_id = p_viewer)
           then 'them' else 'me' end
    else 'none' end
$$;

create function app.demand_visible(d public.demands, p_viewer uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select d.owner_id = p_viewer
      or (d.published_at is not null and d.status in ('active', 'closed', 'archived') and not d.moderation_hidden
          and app.owner_active(d.owner_id))
      or exists (select 1 from public.proposals p where p.demand_id = d.id and p.proposer_id = p_viewer)
$$;

create function app.demand_json(d public.demands, p_viewer uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id, 'ref', d.ref, 'operation', d.operation, 'property_type', d.property_type,
    'country_code', d.country_code, 'city', d.city, 'neighborhood', d.neighborhood,
    'budget_min', d.budget_min, 'budget_max', d.budget_max, 'currency', d.currency,
    'bedrooms_min', d.bedrooms_min, 'purpose', d.purpose, 'development_stage', d.development_stage,
    'requirements', d.requirements, 'status', d.status, 'published_at', d.published_at,
    'closed_at', d.closed_at, 'updated_at', d.updated_at, 'is_mine', d.owner_id = p_viewer,
    'moderation_hidden', case when d.owner_id = p_viewer then d.moderation_hidden else false end,
    'publisher_category', (select pp.category from public.professional_profiles pp where pp.user_id = d.owner_id),
    'proposal_count', (select count(*) from public.proposals p where p.demand_id = d.id and p.status <> 'withdrawn')
  )
$$;

-- ---------- Discovery ----------
create function public.search_demands(
  p_query text default null,
  p_neighborhoods text[] default null,
  p_property_types public.property_type[] default null,
  p_budget_min numeric default null,
  p_budget_max numeric default null,
  p_currency text default null,
  p_bedrooms integer default null,
  p_purposes public.demand_purpose[] default null,
  p_stages public.development_stage[] default null,
  p_published_from timestamptz default null,
  p_published_to timestamptz default null,
  p_scope text default 'active',
  p_sort text default 'recent',
  p_limit integer default 20,
  p_offset integer default 0
) returns table (
  id uuid, ref integer, property_type public.property_type, city text, neighborhood text,
  budget_min numeric, budget_max numeric, currency char(3), bedrooms_min smallint,
  purpose public.demand_purpose, development_stage public.development_stage, requirements text,
  status public.demand_status, published_at timestamptz, closed_at timestamptz,
  publisher_category public.professional_category, is_mine boolean, proposal_count bigint,
  my_proposal_status public.proposal_status, total_count bigint
) language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_q text := nullif(btrim(coalesce(p_query, '')), '');
  v_ts tsquery;
  v_ref integer;
  v_hoods text[];
begin
  if p_scope not in ('active', 'historical', 'all') or p_sort not in ('recent', 'oldest', 'budget_desc', 'budget_asc', 'relevance') then
    perform app.fail('validation');
  end if;
  if char_length(v_q) > 120 then perform app.fail('validation'); end if;
  if v_q ~* '^(req[- ]?)?[0-9]{3,7}$' then
    v_ref := regexp_replace(v_q, '[^0-9]', '', 'g')::integer;
  elsif v_q is not null then
    v_ts := websearch_to_tsquery('spanish', app.norm(v_q));
  end if;
  select array_agg(app.norm(btrim(h))) into v_hoods from unnest(p_neighborhoods) h where btrim(h) <> '';

  return query
  with base as (
    select d.* from public.demands d
    where d.published_at is not null
      and not d.moderation_hidden
      and case p_scope
            when 'active' then d.status = 'active'
            when 'historical' then d.status in ('closed', 'archived')
            else d.status in ('active', 'closed', 'archived') end
      and (v_ref is null or d.ref = v_ref)
      and (v_ts is null or d.search_vector @@ v_ts)
      and (v_hoods is null or app.norm(d.neighborhood) = any (v_hoods))
      and (p_property_types is null or d.property_type = any (p_property_types))
      and (p_currency is null or d.currency = p_currency)
      and (p_budget_min is null or d.budget_max >= p_budget_min)
      and (p_budget_max is null or coalesce(d.budget_min, d.budget_max) <= p_budget_max)
      and (p_bedrooms is null or (case when p_bedrooms >= 4 then d.bedrooms_min >= 4 else d.bedrooms_min = p_bedrooms end))
      and (p_purposes is null or d.purpose = any (p_purposes) or d.purpose = 'either')
      and (p_stages is null or d.development_stage = any (p_stages) or d.development_stage = 'any')
      and (p_published_from is null or d.published_at >= p_published_from)
      and (p_published_to is null or d.published_at < p_published_to)
  )
  select b.id, b.ref, b.property_type, b.city, b.neighborhood, b.budget_min, b.budget_max, b.currency,
    b.bedrooms_min, b.purpose, b.development_stage, b.requirements, b.status, b.published_at, b.closed_at,
    pp.category, b.owner_id = v_uid,
    (select count(*) from public.proposals p where p.demand_id = b.id and p.status <> 'withdrawn'),
    (select p.status from public.proposals p where p.demand_id = b.id and p.proposer_id = v_uid order by p.created_at desc limit 1),
    count(*) over ()
  from base b
  join public.professional_profiles pp on pp.user_id = b.owner_id
  where app.owner_active(b.owner_id)
  order by
    case when p_sort = 'relevance' and v_ts is not null then ts_rank(b.search_vector, v_ts) end desc nulls last,
    case when p_sort = 'budget_desc' then b.budget_max end desc nulls last,
    case when p_sort = 'budget_asc' then b.budget_max end asc nulls last,
    case when p_sort = 'oldest' then b.published_at end asc,
    b.published_at desc, b.ref desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
end $$;

create function public.list_neighborhoods() returns table (neighborhood text, active_count bigint)
language sql stable security definer set search_path = ''
as $$
  select min(d.neighborhood), count(*) filter (where d.status = 'active')
  from public.demands d
  where app.require_active() is not null and d.published_at is not null and not d.moderation_hidden
    and app.owner_active(d.owner_id)
  group by app.norm(d.neighborhood)
  order by 2 desc, 1
$$;

create function public.get_demand(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_d public.demands; v_out jsonb;
begin
  select * into v_d from public.demands d where d.id = p_id;
  if not found or not app.demand_visible(v_d, v_uid) then perform app.fail('not_found'); end if;
  v_out := app.demand_json(v_d, v_uid);
  v_out := v_out || jsonb_build_object(
    'my_proposal', (select jsonb_build_object('id', p.id, 'status', p.status) from public.proposals p
                    where p.demand_id = p_id and p.proposer_id = v_uid order by p.created_at desc limit 1),
    'can_propose', v_d.status = 'active' and v_d.owner_id <> v_uid and not v_d.moderation_hidden and app.owner_active(v_d.owner_id)
      and not exists (select 1 from public.proposals p where p.demand_id = p_id and p.proposer_id = v_uid
                      and p.status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance', 'matched')));
  if v_d.owner_id = v_uid then
    v_out := v_out || jsonb_build_object('proposal_breakdown', (
      select coalesce(jsonb_object_agg(s, n), '{}'::jsonb) from (
        select p.status::text s, count(*) n from public.proposals p where p.demand_id = p_id group by p.status) x));
  end if;
  return v_out;
end $$;

-- ---------- Proposals ----------
create function public.list_proposals(p_box text default 'all', p_group text default 'all')
returns table (
  id uuid, status public.proposal_status, my_role text, next_actor text, message text,
  created_at timestamptz, updated_at timestamptz, demand_id uuid, demand_ref integer,
  property_type public.property_type, neighborhood text, city text, budget_min numeric, budget_max numeric,
  currency char(3), bedrooms_min smallint, demand_status public.demand_status,
  counterpart_category public.professional_category, counterpart_name text, match_id uuid
) language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active();
begin
  if p_box not in ('received', 'sent', 'all') or p_group not in ('open', 'pending', 'matched', 'closed', 'all') then
    perform app.fail('validation');
  end if;
  return query
  select p.id, p.status,
    case when p.proposer_id = v_uid then 'proposer' else 'owner' end,
    app.next_actor(p, v_uid), p.message, p.created_at, p.updated_at, d.id, d.ref, d.property_type, d.neighborhood, d.city,
    d.budget_min, d.budget_max, d.currency, d.bedrooms_min, d.status, cp.category,
    case when m.id is not null then cp.display_name end, m.id
  from public.proposals p
  join public.demands d on d.id = p.demand_id
  join public.professional_profiles cp on cp.user_id = case when p.proposer_id = v_uid then p.demand_owner_id else p.proposer_id end
  left join public.matches m on m.proposal_id = p.id
  where v_uid in (p.proposer_id, p.demand_owner_id)
    and (p_box = 'all' or (p_box = 'sent' and p.proposer_id = v_uid) or (p_box = 'received' and p.demand_owner_id = v_uid))
    and case p_group
          when 'open' then p.status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance')
          when 'pending' then app.next_actor(p, v_uid) = 'me'
          when 'matched' then p.status = 'matched'
          when 'closed' then p.status in ('declined', 'withdrawn', 'cancelled')
          else true end
  order by (app.next_actor(p, v_uid) = 'me') desc, p.updated_at desc
  limit 200;
end $$;

create function public.get_proposal(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_p public.proposals;
  v_d public.demands;
  v_cp public.professional_profiles;
  v_match uuid;
begin
  select * into v_p from public.proposals p where p.id = p_id and v_uid in (p.proposer_id, p.demand_owner_id);
  if not found then perform app.fail('not_found'); end if;
  select * into v_d from public.demands d where d.id = v_p.demand_id;
  select * into v_cp from public.professional_profiles pp
    where pp.user_id = case when v_p.proposer_id = v_uid then v_p.demand_owner_id else v_p.proposer_id end;
  select m.id into v_match from public.matches m where m.proposal_id = p_id;
  return jsonb_build_object(
    'id', v_p.id, 'status', v_p.status, 'message', v_p.message, 'created_at', v_p.created_at,
    'updated_at', v_p.updated_at, 'closed_at', v_p.closed_at,
    'my_role', case when v_p.proposer_id = v_uid then 'proposer' else 'owner' end,
    'next_actor', app.next_actor(v_p, v_uid),
    'demand', app.demand_json(v_d, v_uid),
    'response', (select jsonb_build_object('kind', r.kind, 'message', r.message, 'created_at', r.created_at)
                 from public.proposal_responses r where r.proposal_id = p_id),
    'accepted_by_me', exists (select 1 from public.proposal_acceptances a where a.proposal_id = p_id and a.user_id = v_uid),
    'accepted_by_them', exists (select 1 from public.proposal_acceptances a where a.proposal_id = p_id and a.user_id = v_cp.user_id),
    'counterpart', case when v_match is null
      then jsonb_build_object('category', v_cp.category)
      else jsonb_build_object('category', v_cp.category, 'display_name', v_cp.display_name,
             'organization', (select o.name from public.organizations o where o.id = v_cp.organization_id)) end,
    'match_id', v_match
  );
end $$;

-- ---------- Connections and contact disclosure ----------
create function public.list_connections()
returns table (
  match_id uuid, created_at timestamptz, proposal_id uuid, my_role text, demand_id uuid, demand_ref integer,
  property_type public.property_type, neighborhood text, budget_max numeric, currency char(3),
  counterpart_name text, counterpart_category public.professional_category, counterpart_organization text
) language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active();
begin
  return query
  select m.id, m.created_at, m.proposal_id, case when m.owner_id = v_uid then 'owner' else 'proposer' end,
    d.id, d.ref, d.property_type, d.neighborhood, d.budget_max, d.currency,
    cp.display_name, cp.category, o.name
  from public.matches m
  join public.demands d on d.id = m.demand_id
  join public.professional_profiles cp on cp.user_id = case when m.owner_id = v_uid then m.proposer_id else m.owner_id end
  left join public.organizations o on o.id = cp.organization_id
  where v_uid in (m.owner_id, m.proposer_id)
  order by m.created_at desc;
end $$;

-- Returns counterpart contact data. Only for the two matched parties, only after the
-- contact exchange exists. Every first disclosure per party is audited.
create function public.get_connection(p_match_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := app.require_active();
  v_m public.matches;
  v_x public.contact_exchanges;
  v_other uuid;
  v_ref integer;
begin
  select * into v_m from public.matches m where m.id = p_match_id and v_uid in (m.owner_id, m.proposer_id);
  if not found then perform app.fail('not_found'); end if;
  select * into v_x from public.contact_exchanges x where x.match_id = p_match_id;
  if not found then perform app.fail('not_found'); end if;
  v_other := case when v_m.owner_id = v_uid then v_m.proposer_id else v_m.owner_id end;
  select d.ref into v_ref from public.demands d where d.id = v_m.demand_id;

  if v_m.owner_id = v_uid and v_x.owner_first_viewed_at is null then
    update public.contact_exchanges set owner_first_viewed_at = now() where id = v_x.id;
    perform app.audit(v_uid, 'contact.disclosed', 'match', p_match_id, jsonb_build_object('demand_ref', v_ref, 'viewer_role', 'owner'));
  elsif v_m.proposer_id = v_uid and v_x.proposer_first_viewed_at is null then
    update public.contact_exchanges set proposer_first_viewed_at = now() where id = v_x.id;
    perform app.audit(v_uid, 'contact.disclosed', 'match', p_match_id, jsonb_build_object('demand_ref', v_ref, 'viewer_role', 'proposer'));
  end if;

  return jsonb_build_object(
    'match_id', v_m.id, 'created_at', v_m.created_at, 'authorized_at', v_x.authorized_at,
    'proposal_id', v_m.proposal_id,
    'my_role', case when v_m.owner_id = v_uid then 'owner' else 'proposer' end,
    'demand', (select app.demand_json(d, v_uid) from public.demands d where d.id = v_m.demand_id),
    'counterpart', (
      select jsonb_build_object(
        'display_name', pp.display_name, 'category', pp.category, 'headline', pp.headline, 'city', pp.city,
        'organization', o.name, 'organization_kind', o.kind,
        'email', c.email, 'phone', c.phone, 'whatsapp', c.whatsapp)
      from public.professional_profiles pp
      left join public.organizations o on o.id = pp.organization_id
      left join public.professional_contacts c on c.user_id = pp.user_id
      where pp.user_id = v_other)
  );
end $$;

-- ---------- Workspace ----------
create function public.dashboard_summary() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active();
begin
  return jsonb_build_object(
    'active_demands', (select count(*) from public.demands d where d.owner_id = v_uid and d.status = 'active'),
    'draft_demands', (select count(*) from public.demands d where d.owner_id = v_uid and d.status = 'draft'),
    'received_open', (select count(*) from public.proposals p where p.demand_owner_id = v_uid and p.status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance')),
    'sent_open', (select count(*) from public.proposals p where p.proposer_id = v_uid and p.status in ('proposal_sent', 'interest_confirmed', 'awaiting_acceptance')),
    'pending_actions', (select count(*) from public.proposals p where v_uid in (p.proposer_id, p.demand_owner_id) and app.next_actor(p, v_uid) = 'me'),
    'connections', (select count(*) from public.matches m where v_uid in (m.owner_id, m.proposer_id)),
    'unread_notifications', (select count(*) from public.notifications n where n.user_id = v_uid and n.read_at is null),
    'marketplace_active', (select count(*) from public.demands d where d.status = 'active' and not d.moderation_hidden),
    'marketplace_last_24h', (select count(*) from public.demands d where d.status = 'active' and not d.moderation_hidden and d.published_at > now() - interval '24 hours'),
    'is_admin', app.is_admin()
  );
end $$;

create function public.touch_last_seen() returns void
language sql security definer set search_path = ''
as $$
  update public.professional_profiles set last_seen_at = now()
  where user_id = auth.uid() and status = 'active' and (last_seen_at is null or last_seen_at < now() - interval '10 minutes')
$$;

-- ---------- Account ----------
create function public.update_profile(p_display_name text, p_category public.professional_category, p_headline text default null, p_city text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active();
begin
  if char_length(btrim(coalesce(p_display_name, ''))) not between 2 and 80 then perform app.fail('validation'); end if;
  if app.contains_contact_info(p_display_name) or app.contains_contact_info(p_city) then perform app.fail('contact_info_detected'); end if;
  update public.professional_profiles set display_name = btrim(p_display_name), category = p_category,
    headline = app.check_text(p_headline, 0, 140), city = nullif(btrim(p_city), ''), updated_at = now()
  where user_id = v_uid;
  perform app.audit(v_uid, 'profile.updated', 'profile', v_uid);
end $$;

create function public.update_contact(p_email text default null, p_phone text default null, p_whatsapp text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active();
begin
  if coalesce(nullif(btrim(p_email), ''), nullif(btrim(p_phone), ''), nullif(btrim(p_whatsapp), '')) is null then perform app.fail('contact_required'); end if;
  insert into public.professional_contacts (user_id, email, phone, whatsapp)
  values (v_uid, nullif(lower(btrim(p_email)), ''), nullif(btrim(p_phone), ''), nullif(btrim(p_whatsapp), ''))
  on conflict (user_id) do update set email = excluded.email, phone = excluded.phone, whatsapp = excluded.whatsapp, updated_at = now();
  perform app.audit(v_uid, 'contact.updated', 'profile', v_uid);
exception when check_violation then perform app.fail('validation');
end $$;

create function public.update_preferences(p_locale public.locale_code, p_theme public.theme_pref)
returns void language sql security definer set search_path = ''
as $$
  update public.professional_profiles set locale = p_locale, theme = p_theme, updated_at = now()
  where user_id = app.require_active()
$$;

create function public.update_organization(p_name text, p_kind public.organization_kind, p_city text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_org uuid := app.org_admin_of(v_uid);
begin
  if v_org is null then perform app.fail('forbidden'); end if;
  perform app.save_organization(v_uid, v_org, p_name, p_kind, p_city, null);
end $$;

-- ---------- Organizations ----------
-- Single write path for organizations (super admin ABM and an org admin editing their own).
create function app.save_organization(p_actor uuid, p_id uuid, p_name text, p_kind public.organization_kind, p_city text,
  p_status public.organization_status) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 120 or p_kind is null then perform app.fail('validation'); end if;
  if app.contains_contact_info(p_name) or app.contains_contact_info(p_city) then perform app.fail('contact_info_detected'); end if;
  if p_id is null then
    insert into public.organizations (name, kind, city, status, created_by)
    values (btrim(p_name), p_kind, nullif(btrim(p_city), ''), coalesce(p_status, 'active'), p_actor)
    returning id into v_id;
    perform app.audit(p_actor, 'organization.created', 'organization', v_id, jsonb_build_object('kind', p_kind));
  else
    update public.organizations set name = btrim(p_name), kind = p_kind, city = nullif(btrim(p_city), ''),
      status = coalesce(p_status, status), updated_at = now()
    where id = p_id returning id into v_id;
    if v_id is null then perform app.fail('not_found'); end if;
    perform app.audit(p_actor, 'organization.updated', 'organization', v_id, jsonb_build_object('status', p_status));
  end if;
  return v_id;
end $$;

create function public.admin_save_organization(p_id uuid, p_name text, p_kind public.organization_kind,
  p_city text default null, p_status public.organization_status default null) returns uuid
language plpgsql security definer set search_path = ''
as $$
begin
  return app.save_organization(app.require_admin(), p_id, p_name, p_kind, p_city, p_status);
end $$;

create function public.admin_list_organizations(p_query text default null)
returns table (id uuid, name text, kind public.organization_kind, city text, status public.organization_status,
  member_count bigint, pending_invitations bigint, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app.require_admin();
  return query
  select o.id, o.name, o.kind, o.city, o.status,
    (select count(*) from public.organization_memberships m where m.organization_id = o.id),
    (select count(*) from public.invitations i where i.organization_id = o.id and i.status = 'pending' and i.expires_at > now()),
    o.created_at
  from public.organizations o
  where p_query is null or app.norm(o.name || ' ' || coalesce(o.city, '')) like '%' || app.norm(p_query) || '%'
  order by o.status, o.name
  limit 500;
end $$;

-- Members and pending invitations of one organization: for super admins (any org) and org admins (their own).
create function app.team_json(p_org uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'organization', (select jsonb_build_object('id', o.id, 'name', o.name, 'kind', o.kind, 'city', o.city, 'status', o.status)
                     from public.organizations o where o.id = p_org),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', pp.user_id, 'display_name', pp.display_name, 'email', u.email,
        'category', pp.category, 'role', m.role, 'status', pp.status, 'last_seen_at', pp.last_seen_at,
        'is_platform_admin', exists (select 1 from public.platform_admins a where a.user_id = pp.user_id))
        order by m.role, pp.display_name)
      from public.organization_memberships m
      join public.professional_profiles pp on pp.user_id = m.user_id
      join auth.users u on u.id = m.user_id
      where m.organization_id = p_org), '[]'::jsonb),
    'invitations', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'email', i.email, 'display_name', i.display_name, 'role', i.role,
        'category', i.category, 'expires_at', i.expires_at, 'created_at', i.created_at) order by i.created_at desc)
      from public.invitations i
      where i.organization_id = p_org and i.status = 'pending' and i.expires_at > now()), '[]'::jsonb))
$$;

create function public.admin_get_organization(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app.require_admin();
  if not exists (select 1 from public.organizations o where o.id = p_id) then perform app.fail('not_found'); end if;
  return app.team_json(p_id);
end $$;

create function public.org_team() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_org uuid := app.org_admin_of(app.require_active());
begin
  if v_org is null then perform app.fail('forbidden'); end if;
  return app.team_json(v_org);
end $$;

-- An org admin changes a teammate's role or suspends/reactivates them. Never themselves (no self-lockout).
create function public.org_set_member(p_user_id uuid, p_role public.org_role, p_status public.account_status)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_org uuid := app.org_admin_of(v_uid);
begin
  if v_org is null then perform app.fail('forbidden'); end if;
  -- Never on yourself, and never on a platform super admin (only another super admin manages them).
  if p_user_id = v_uid or exists (select 1 from public.platform_admins a where a.user_id = p_user_id) then perform app.fail('forbidden'); end if;
  if not exists (select 1 from public.organization_memberships m where m.user_id = p_user_id and m.organization_id = v_org) then
    perform app.fail('not_found');
  end if;
  update public.organization_memberships set role = p_role where user_id = p_user_id and organization_id = v_org;
  update public.professional_profiles set status = p_status, updated_at = now() where user_id = p_user_id;
  perform app.audit(v_uid, 'member.updated', 'profile', p_user_id, jsonb_build_object('role', p_role, 'status', p_status));
end $$;

-- ---------- Invitations ----------
create function public.invitation_preview(p_token text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('email', i.email, 'display_name', i.display_name, 'category', i.category, 'role', i.role,
    'organization_name', o.name, 'organization_kind', o.kind, 'expires_at', i.expires_at)
  from public.invitations i
  join public.organizations o on o.id = i.organization_id and o.status = 'active'
  where i.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and i.status = 'pending' and i.expires_at > now()
$$;

-- The only way to create an invitation. Returns the raw token once (only its hash is stored) so
-- the server can email the link.
create function app.create_invitation(p_actor uuid, p_email text, p_display_name text, p_organization_id uuid,
  p_role public.org_role, p_category public.professional_category, p_note text, p_days integer) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_token text; v_id uuid; v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or p_role is null or p_category is null
     or char_length(btrim(coalesce(p_display_name, ''))) not between 2 and 80 then
    perform app.fail('validation');
  end if;
  if app.contains_contact_info(p_display_name) then perform app.fail('contact_info_detected'); end if;
  if not exists (select 1 from public.organizations o where o.id = p_organization_id and o.status = 'active') then
    perform app.fail('not_found');
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then perform app.fail('already_registered'); end if;
  if exists (select 1 from public.invitations i where i.email = v_email and i.status = 'pending' and i.expires_at > now()) then
    perform app.fail('invitation_pending');
  end if;
  update public.invitations set status = 'revoked' where email = v_email and status = 'pending';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.invitations (email, display_name, token_hash, category, organization_id, role, note, invited_by, expires_at)
  values (v_email, btrim(p_display_name), encode(extensions.digest(v_token, 'sha256'), 'hex'), p_category, p_organization_id,
          p_role, nullif(btrim(p_note), ''), p_actor, now() + make_interval(days => least(greatest(coalesce(p_days, 14), 1), 60)))
  returning id into v_id;
  perform app.audit(p_actor, 'invitation.created', 'invitation', v_id,
    jsonb_build_object('organization_id', p_organization_id, 'role', p_role, 'category', p_category));
  return app.invitation_mail_json(v_id, v_token);
end $$;

-- What the server needs to send the invitation email.
create function app.invitation_mail_json(p_id uuid, p_token text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', i.id, 'token', p_token, 'email', i.email, 'display_name', i.display_name,
    'role', i.role, 'organization_name', o.name, 'expires_at', i.expires_at,
    'invited_by', (select pp.display_name from public.professional_profiles pp where pp.user_id = i.invited_by))
  from public.invitations i join public.organizations o on o.id = i.organization_id where i.id = p_id
$$;

create function public.admin_create_invitation(p_email text, p_display_name text, p_organization_id uuid, p_role public.org_role,
  p_category public.professional_category, p_note text default null, p_days integer default 14) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  return app.create_invitation(app.require_admin(), p_email, p_display_name, p_organization_id, p_role, p_category, p_note, p_days);
end $$;

create function public.org_create_invitation(p_email text, p_display_name text, p_role public.org_role,
  p_category public.professional_category, p_note text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_org uuid := app.org_admin_of(v_uid);
begin
  if v_org is null then perform app.fail('forbidden'); end if;
  perform app.rate_limit((select count(*) from public.invitations i where i.invited_by = v_uid and i.created_at > now() - interval '1 day'), 50);
  return app.create_invitation(v_uid, p_email, p_display_name, v_org, p_role, p_category, p_note, 14);
end $$;

-- Super admins manage any invitation; org admins only their organization's.
create function app.require_invitation_manager(p_id uuid) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := app.require_active(); v_org uuid;
begin
  select i.organization_id into v_org from public.invitations i where i.id = p_id;
  if v_org is null then perform app.fail('not_found'); end if;
  if not exists (select 1 from public.platform_admins a where a.user_id = v_uid) and app.org_admin_of(v_uid) is distinct from v_org then
    perform app.fail('not_found');
  end if;
  return v_uid;
end $$;

create function public.revoke_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_invitation_manager(p_id);
begin
  update public.invitations set status = 'revoked' where id = p_id and status = 'pending';
  if not found then perform app.fail('not_found'); end if;
  perform app.audit(v_uid, 'invitation.revoked', 'invitation', p_id);
end $$;

-- Issues a fresh token (the old link stops working) and extends the expiry, for re-sending the email.
create function public.reissue_invitation(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_invitation_manager(p_id); v_token text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  update public.invitations set token_hash = encode(extensions.digest(v_token, 'sha256'), 'hex'),
    expires_at = greatest(expires_at, now() + interval '14 days')
  where id = p_id and status = 'pending';
  if not found then perform app.fail('not_found'); end if;
  perform app.audit(v_uid, 'invitation.reissued', 'invitation', p_id);
  return app.invitation_mail_json(p_id, v_token);
end $$;

-- Called by the server with the service role after it created the auth user with the chosen password.
create function public.complete_invitation(p_token text, p_user_id uuid, p_display_name text, p_locale public.locale_code default 'es-UY')
returns void language plpgsql security definer set search_path = ''
as $$
declare v_inv public.invitations;
begin
  select * into v_inv from public.invitations i
  where i.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') for update;
  if not found or v_inv.status <> 'pending' or v_inv.expires_at <= now()
     or not exists (select 1 from public.organizations o where o.id = v_inv.organization_id and o.status = 'active') then
    perform app.fail('invitation_invalid');
  end if;
  if char_length(btrim(coalesce(p_display_name, ''))) not between 2 and 80 then perform app.fail('validation'); end if;
  if app.contains_contact_info(p_display_name) then perform app.fail('contact_info_detected'); end if;

  insert into public.professional_profiles (user_id, display_name, category, organization_id, locale)
  values (p_user_id, btrim(p_display_name), v_inv.category, v_inv.organization_id, p_locale);
  insert into public.organization_memberships (organization_id, user_id, role, is_primary) values (v_inv.organization_id, p_user_id, v_inv.role, true);
  -- The invited address is the default professional contact; the user can change it in their account.
  insert into public.professional_contacts (user_id, email) values (p_user_id, v_inv.email);
  update public.invitations set status = 'accepted', accepted_at = now(), accepted_user_id = p_user_id where id = v_inv.id;
  perform app.audit(p_user_id, 'invitation.accepted', 'invitation', v_inv.id,
    jsonb_build_object('organization_id', v_inv.organization_id, 'role', v_inv.role));
end $$;

-- ---------- Administration ----------
-- Admins see account metadata needed to run the pilot. They do not see private contacts,
-- proposal contents or responses.
create function public.admin_list_users(p_query text default null, p_status public.account_status default null,
  p_organization_id uuid default null)
returns table (
  user_id uuid, display_name text, category public.professional_category, organization_id uuid, organization text,
  org_role public.org_role, email text, status public.account_status, is_admin boolean, last_seen_at timestamptz,
  created_at timestamptz, demand_count bigint, proposal_count bigint
) language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app.require_admin();
  return query
  select pp.user_id, pp.display_name, pp.category, o.id, o.name, m.role, u.email::text, pp.status,
    exists (select 1 from public.platform_admins a where a.user_id = pp.user_id), pp.last_seen_at, pp.created_at,
    (select count(*) from public.demands d where d.owner_id = pp.user_id),
    (select count(*) from public.proposals p where p.proposer_id = pp.user_id)
  from public.professional_profiles pp
  join auth.users u on u.id = pp.user_id
  left join public.organization_memberships m on m.user_id = pp.user_id and m.is_primary
  left join public.organizations o on o.id = m.organization_id
  where (p_status is null or pp.status = p_status)
    and (p_organization_id is null or o.id = p_organization_id)
    and (p_query is null or app.norm(pp.display_name || ' ' || coalesce(o.name, '') || ' ' || u.email) like '%' || app.norm(p_query) || '%')
  order by pp.created_at desc
  limit 500;
end $$;

create function public.admin_set_account_status(p_user_id uuid, p_status public.account_status)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_admin();
begin
  if p_user_id = v_uid then perform app.fail('forbidden'); end if;
  update public.professional_profiles set status = p_status, updated_at = now() where user_id = p_user_id;
  if not found then perform app.fail('not_found'); end if;
  perform app.audit(v_uid, case when p_status = 'active' then 'account.activated' else 'account.suspended' end, 'profile', p_user_id);
end $$;

-- Edit a user: name, category, organization and role (moving them between organizations).
create function public.admin_update_member(p_user_id uuid, p_display_name text, p_category public.professional_category,
  p_organization_id uuid, p_role public.org_role) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_admin();
begin
  if char_length(btrim(coalesce(p_display_name, ''))) not between 2 and 80 or p_role is null then perform app.fail('validation'); end if;
  if app.contains_contact_info(p_display_name) then perform app.fail('contact_info_detected'); end if;
  if not exists (select 1 from public.organizations o where o.id = p_organization_id) then perform app.fail('not_found'); end if;
  update public.professional_profiles set display_name = btrim(p_display_name), category = p_category,
    organization_id = p_organization_id, updated_at = now()
  where user_id = p_user_id;
  if not found then perform app.fail('not_found'); end if;
  delete from public.organization_memberships where user_id = p_user_id;
  insert into public.organization_memberships (organization_id, user_id, role, is_primary) values (p_organization_id, p_user_id, p_role, true);
  perform app.audit(v_uid, 'member.updated', 'profile', p_user_id,
    jsonb_build_object('organization_id', p_organization_id, 'role', p_role, 'category', p_category));
end $$;

-- Grant or revoke platform super admin. Never on yourself, so there is always another admin to undo it.
create function public.admin_set_platform_admin(p_user_id uuid, p_enabled boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_admin();
begin
  if p_user_id = v_uid then perform app.fail('forbidden'); end if;
  if not exists (select 1 from public.professional_profiles pp where pp.user_id = p_user_id) then perform app.fail('not_found'); end if;
  if p_enabled then
    insert into public.platform_admins (user_id) values (p_user_id) on conflict do nothing;
  else
    delete from public.platform_admins where user_id = p_user_id;
  end if;
  perform app.audit(v_uid, case when p_enabled then 'admin.granted' else 'admin.revoked' end, 'profile', p_user_id);
end $$;

create function public.admin_list_invitations(p_organization_id uuid default null)
returns table (id uuid, email text, display_name text, organization_id uuid, organization_name text, role public.org_role,
  category public.professional_category, status public.invitation_status, expired boolean, expires_at timestamptz,
  accepted_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app.require_admin();
  return query select i.id, i.email, i.display_name, o.id, o.name, i.role, i.category, i.status,
    i.status = 'pending' and i.expires_at <= now(), i.expires_at, i.accepted_at, i.created_at
  from public.invitations i join public.organizations o on o.id = i.organization_id
  where p_organization_id is null or i.organization_id = p_organization_id
  order by i.created_at desc limit 500;
end $$;

create function public.admin_list_reports(p_status public.report_status default 'open')
returns table (id uuid, demand_id uuid, demand_ref integer, neighborhood text, requirements text, demand_hidden boolean,
  reason public.report_reason, details text, status public.report_status, created_at timestamptz, resolved_at timestamptz, resolution_note text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app.require_admin();
  return query select r.id, d.id, d.ref, d.neighborhood, d.requirements, d.moderation_hidden, r.reason, r.details, r.status,
    r.created_at, r.resolved_at, r.resolution_note
  from public.reports r join public.demands d on d.id = r.demand_id
  where p_status is null or r.status = p_status
  order by r.created_at desc limit 500;
end $$;

create function public.admin_list_demands(p_query text default null, p_hidden boolean default null)
returns table (id uuid, ref integer, property_type public.property_type, neighborhood text, budget_max numeric, currency char(3),
  status public.demand_status, moderation_hidden boolean, moderation_reason text, requirements text, published_at timestamptz,
  open_reports bigint)
language plpgsql stable security definer set search_path = ''
as $$
declare v_ts tsquery;
begin
  perform app.require_admin();
  if nullif(btrim(p_query), '') is not null then v_ts := websearch_to_tsquery('spanish', app.norm(p_query)); end if;
  return query select d.id, d.ref, d.property_type, d.neighborhood, d.budget_max, d.currency, d.status, d.moderation_hidden,
    d.moderation_reason, d.requirements, d.published_at,
    (select count(*) from public.reports r where r.demand_id = d.id and r.status = 'open')
  from public.demands d
  where d.published_at is not null
    and (p_hidden is null or d.moderation_hidden = p_hidden)
    and (v_ts is null or d.search_vector @@ v_ts or d.ref::text = btrim(p_query))
  order by 12 desc, d.published_at desc limit 200;
end $$;

create function public.admin_set_demand_visibility(p_demand_id uuid, p_hidden boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_admin(); v_ref integer;
begin
  update public.demands set moderation_hidden = p_hidden, moderation_reason = case when p_hidden then nullif(btrim(p_reason), '') end
  where id = p_demand_id returning ref into v_ref;
  if v_ref is null then perform app.fail('not_found'); end if;
  if p_hidden then perform app.cancel_open_proposals(p_demand_id, v_ref); end if;
  perform app.audit(v_uid, case when p_hidden then 'demand.hidden' else 'demand.restored' end, 'demand', p_demand_id, jsonb_build_object('ref', v_ref));
end $$;

create function public.admin_resolve_report(p_id uuid, p_status public.report_status, p_note text default null, p_hide_demand boolean default false)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := app.require_admin(); v_r public.reports;
begin
  if p_status = 'open' then perform app.fail('validation'); end if;
  select * into v_r from public.reports r where r.id = p_id for update;
  if not found then perform app.fail('not_found'); end if;
  update public.reports set status = p_status, resolved_by = v_uid, resolved_at = now(), resolution_note = nullif(btrim(p_note), '') where id = p_id;
  if p_hide_demand then perform public.admin_set_demand_visibility(v_r.demand_id, true, p_note); end if;
  perform app.audit(v_uid, 'report.' || p_status::text, 'report', p_id);
end $$;

create function public.admin_audit_events(p_action text default null, p_limit integer default 100)
returns table (id bigint, actor_name text, action text, entity_type text, entity_id uuid, metadata jsonb, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform app.require_admin();
  return query select e.id, pp.display_name, e.action, e.entity_type, e.entity_id, e.metadata, e.created_at
  from public.audit_events e left join public.professional_profiles pp on pp.user_id = e.actor_id
  where p_action is null or e.action like p_action || '%'
  order by e.created_at desc limit least(greatest(p_limit, 1), 500);
end $$;

-- Pilot metrics (docs/PRD.md §Success metrics). Monthly Qualified Connections = unique
-- accepted professional pairs per demand per calendar month. Not a measure of transactions.
create function public.admin_metrics(p_months integer default 6) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_from date;
begin
  perform app.require_admin();
  v_from := (date_trunc('month', now()) - make_interval(months => least(greatest(p_months, 1), 24) - 1))::date;
  return jsonb_build_object(
    'totals', jsonb_build_object(
      'professionals', (select count(*) from public.professional_profiles where status = 'active'),
      'active_professionals_30d', (select count(distinct actor_id) from public.audit_events where created_at > now() - interval '30 days'),
      'published_demands', (select count(*) from public.demands where published_at is not null),
      'active_demands', (select count(*) from public.demands where status = 'active'),
      'proposals', (select count(*) from public.proposals),
      'matches', (select count(*) from public.matches),
      'proposals_per_demand', (select round(count(p.*)::numeric / nullif(count(distinct d.id), 0), 2)
                               from public.demands d left join public.proposals p on p.demand_id = d.id where d.published_at is not null),
      'demand_response_rate', (select round(avg(case when exists (select 1 from public.proposals p where p.demand_id = d.id) then 1 else 0 end), 3)
                               from public.demands d where d.published_at is not null),
      'proposal_acceptance_rate', (select round(count(*) filter (where status = 'matched')::numeric
                                   / nullif(count(*) filter (where status in ('matched', 'declined')), 0), 3) from public.proposals),
      'median_hours_to_first_proposal', (select round((percentile_cont(0.5) within group (order by extract(epoch from fp - d.published_at)) / 3600)::numeric, 1)
          from public.demands d join lateral (select min(p.created_at) fp from public.proposals p where p.demand_id = d.id) x on x.fp is not null),
      'median_hours_to_match', (select round((percentile_cont(0.5) within group (order by extract(epoch from m.created_at - p.created_at)) / 3600)::numeric, 1)
          from public.matches m join public.proposals p on p.id = m.proposal_id)
    ),
    'monthly', (
      select coalesce(jsonb_agg(row_to_json(x) order by x.month), '[]'::jsonb) from (
        select to_char(g.month, 'YYYY-MM') as month,
          (select count(*) from public.demands d where date_trunc('month', d.published_at) = g.month) as published_demands,
          (select count(*) from public.proposals p where date_trunc('month', p.created_at) = g.month) as proposals,
          (select count(distinct (m.demand_id, least(m.owner_id, m.proposer_id), greatest(m.owner_id, m.proposer_id)))
             from public.matches m where date_trunc('month', m.created_at) = g.month) as qualified_connections,
          (select count(distinct e.actor_id) from public.audit_events e where date_trunc('month', e.created_at) = g.month) as active_professionals
        from generate_series(v_from::timestamptz, date_trunc('month', now()), interval '1 month') as g(month)
      ) x)
  );
end $$;
