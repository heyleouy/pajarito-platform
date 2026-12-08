-- Row Level Security and privileges.
-- Model: the client SDK (anon/authenticated) can read only rows it owns or participates in,
-- and cannot write any table directly. All mutations go through SECURITY DEFINER functions
-- that enforce the business rules. Cross-party reads (discovery, counterpart details,
-- contacts) go through functions that return privacy-filtered shapes.

do $$
declare t text;
begin
  foreach t in array array[
    'organizations', 'professional_profiles', 'organization_memberships', 'professional_contacts',
    'platform_admins', 'invitations', 'demands', 'proposals', 'proposal_responses',
    'proposal_acceptances', 'matches', 'contact_exchanges', 'notifications', 'reports', 'audit_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, public', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

revoke all on sequence public.demand_ref_seq from anon, authenticated, public;

-- Identity helpers (stable, evaluated once per statement when wrapped in a subselect).
create function app.uid() returns uuid language sql stable set search_path = '' as $$ select auth.uid() $$;

create function app.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.platform_admins a where a.user_id = auth.uid()) $$;

create function app.is_participant(p_proposal uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.proposals p
    where p.id = p_proposal and auth.uid() in (p.proposer_id, p.demand_owner_id)
  )
$$;

create policy own_profile on public.professional_profiles for select to authenticated
  using (user_id = (select app.uid()));
create policy own_contact on public.professional_contacts for select to authenticated
  using (user_id = (select app.uid()));
create policy own_membership on public.organization_memberships for select to authenticated
  using (user_id = (select app.uid()));
create policy own_organization on public.organizations for select to authenticated
  using (exists (select 1 from public.organization_memberships m where m.organization_id = id and m.user_id = (select app.uid())));
create policy self_admin on public.platform_admins for select to authenticated
  using (user_id = (select app.uid()));

create policy own_demands on public.demands for select to authenticated
  using (owner_id = (select app.uid()));

create policy participant_proposals on public.proposals for select to authenticated
  using ((select app.uid()) in (proposer_id, demand_owner_id));
create policy participant_responses on public.proposal_responses for select to authenticated
  using (app.is_participant(proposal_id));
create policy participant_acceptances on public.proposal_acceptances for select to authenticated
  using (app.is_participant(proposal_id));
create policy participant_matches on public.matches for select to authenticated
  using ((select app.uid()) in (owner_id, proposer_id));
create policy participant_exchanges on public.contact_exchanges for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id and (select app.uid()) in (m.owner_id, m.proposer_id)));

create policy own_notifications on public.notifications for select to authenticated
  using (user_id = (select app.uid()));
create policy own_reports on public.reports for select to authenticated
  using (reporter_id = (select app.uid()));

-- invitations and audit_events: no client policy at all. Admin access is through admin_* functions.
