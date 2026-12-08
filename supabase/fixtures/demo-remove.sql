-- Removes the optional demo marketplace loaded by `pnpm db:seed:demo` (see scripts/gen-demo-seed.py).
-- Demo data = accounts with e-mails ending in `.demo.test` and organizations with ids `0d000000-0000-4000-8000-…`.
-- Deleting the auth users cascades to their profiles, demands, proposals, responses, matches,
-- contact exchanges and notifications. Organizations and audit events are removed explicitly.
-- Refuses (and changes nothing) if a non-demo account belongs to a demo organization.
\set ON_ERROR_STOP on
begin;

create temporary table demo_users on commit drop as
  select id from auth.users where email like '%.demo.test';
create temporary table demo_orgs on commit drop as
  select id from public.organizations where id::text like '0d000000-0000-4000-8000-%';

do $$
declare v_blocking text;
begin
  select string_agg(pp.display_name || ' (' || o.name || ')', ', ') into v_blocking
  from public.professional_profiles pp join public.organizations o on o.id = pp.organization_id
  where pp.organization_id in (select id from demo_orgs) and pp.user_id not in (select id from demo_users);
  if v_blocking is not null then
    raise exception 'Real accounts belong to demo organizations: %. Move them to another organization first (Admin → Usuarios).', v_blocking;
  end if;
end $$;

-- Audit events by demo actors, or about demo rows (collected before the cascade removes them).
create temporary table demo_entities on commit drop as
  select id from demo_orgs
  union all select id from demo_users
  union all select d.id from public.demands d where d.owner_id in (select id from demo_users)
  union all select p.id from public.proposals p where p.proposer_id in (select id from demo_users) or p.demand_owner_id in (select id from demo_users)
  union all select m.id from public.matches m where m.owner_id in (select id from demo_users) or m.proposer_id in (select id from demo_users)
  union all select i.id from public.invitations i where i.organization_id in (select id from demo_orgs)
  union all select r.id from public.reports r where r.reporter_id in (select id from demo_users);

select
  (select count(*) from demo_users) as demo_accounts,
  (select count(*) from demo_orgs) as demo_organizations,
  (select count(*) from public.demands where owner_id in (select id from demo_users)) as demands,
  (select count(*) from public.proposals where proposer_id in (select id from demo_users) or demand_owner_id in (select id from demo_users)) as proposals,
  (select count(*) from public.proposals p where (p.proposer_id in (select id from demo_users)) <> (p.demand_owner_id in (select id from demo_users))) as proposals_with_real_accounts
\gset
\echo Removing :demo_accounts demo accounts, :demo_organizations organizations, :demands demands, :proposals proposals (:proposals_with_real_accounts involved a real account).

delete from public.audit_events
where actor_id in (select id from demo_users) or entity_id in (select id from demo_entities);
delete from auth.users where id in (select id from demo_users);
delete from public.organizations where id in (select id from demo_orgs);

commit;
