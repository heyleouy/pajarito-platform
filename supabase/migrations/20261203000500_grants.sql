-- Function privileges. Default: nobody. Then grant explicitly.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon, authenticated;

-- RLS policy expressions run as the caller, so they need these two helpers.
grant usage on schema app to authenticated;
grant execute on function app.uid() to authenticated;
grant execute on function app.is_participant(uuid) to authenticated;

-- Anonymous: only check an invitation token.
grant execute on function public.invitation_preview(text) to anon, authenticated;

-- Server-only (service role): finish onboarding after creating the auth user.
grant execute on function public.complete_invitation(text, uuid, text, public.locale_code) to service_role;

-- Authenticated professionals.
do $$
declare f text;
begin
  foreach f in array array[
    'create_demand', 'update_demand', 'publish_demand', 'close_demand', 'archive_demand',
    'submit_proposal', 'respond_to_proposal', 'accept_proposal', 'decline_proposal', 'withdraw_proposal',
    'mark_notifications_read', 'report_demand', 'search_demands', 'list_neighborhoods', 'get_demand',
    'list_proposals', 'get_proposal', 'list_connections', 'get_connection', 'dashboard_summary',
    'touch_last_seen', 'update_profile', 'update_contact', 'update_preferences', 'update_organization',
    'admin_list_users', 'admin_set_account_status', 'admin_create_invitation', 'admin_list_invitations',
    'revoke_invitation', 'reissue_invitation', 'admin_save_organization', 'admin_list_organizations',
    'admin_get_organization', 'admin_update_member', 'admin_set_platform_admin', 'org_team', 'org_set_member',
    'org_create_invitation', 'admin_list_reports', 'admin_list_demands', 'admin_set_demand_visibility',
    'admin_resolve_report', 'admin_audit_events', 'admin_metrics'
  ] loop
    execute (
      select string_agg(format('grant execute on function %s to authenticated', p.oid::regprocedure), '; ')
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = f
    );
  end loop;
end $$;

-- Future functions in public are not executable by default.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
