/** Organizations, roles and invitations: who may manage whom, and the invitation lifecycle. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { anon, as, failsWith, ok, service, sql, uuid } from './helpers';

const CARRASCO = '0a000000-0000-4000-8000-000000000008';
let ADMIN: SupabaseClient, ORG_ADMIN: SupabaseClient, AGENT: SupabaseClient, B: SupabaseClient;
beforeAll(async () => {
  [ADMIN, ORG_ADMIN, AGENT, B] = await Promise.all([as('admin'), as('orgAdmin'), as('agent'), as('b')]);
});

interface Mail {
  id: string;
  token: string;
  email: string;
  organization_name: string;
  role: string;
}
interface Team {
  organization: { id: string; name: string };
  members: { user_id: string; role: string; email: string }[];
  invitations: { id: string }[];
}
const org = (v: { p_id?: string; p_name: string; p_kind: string; p_city?: string; p_status?: string }) => ({
  p_id: null,
  p_city: null,
  p_status: null,
  ...v,
});
/** Letters only: long digit runs in names are rejected as possible phone numbers. */
const tag = () =>
  Math.random()
    .toString(36)
    .replace(/[^a-z]/g, '')
    .slice(0, 6);
const userId = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id;
const email = (tag: string) => `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@int.test`;

/** What /invite does server-side: create the auth user, then complete the invitation. */
async function accept(token: string, mailTo: string, name = 'Persona Invitada') {
  const svc = service();
  const { data, error } = await svc.auth.admin.createUser({ email: mailTo, password: 'Invitada-2026x', email_confirm: true });
  if (error) throw error;
  const uid = data.user.id;
  const res = await svc.rpc('complete_invitation', { p_token: token, p_user_id: uid, p_display_name: name, p_locale: 'es-UY' });
  if (res.error) await svc.auth.admin.deleteUser(uid);
  return { uid, error: res.error };
}

describe('super admin: organizations and invitations', () => {
  it('creates an organization, invites into it, and the invitee joins with the chosen role', async () => {
    const orgId = await ok(ADMIN.rpc('admin_save_organization', org({ p_name: `Inmobiliaria Test ${tag()}`, p_kind: 'agency', p_city: 'Montevideo' })));
    const to = email('exec');
    const inv = (await ok(
      ADMIN.rpc('admin_create_invitation', {
        p_email: to,
        p_display_name: 'Lucía Ejecutiva',
        p_organization_id: orgId,
        p_role: 'sales_executive',
        p_category: 'developer',
      }),
    )) as Mail;
    expect(inv).toMatchObject({ email: to, role: 'sales_executive' });
    // Only the hash is stored.
    expect(sql(`select count(*) from public.invitations where token_hash = '${inv.token}'`)).toEqual(['0']);
    expect(await ok(anon().rpc('invitation_preview', { p_token: inv.token }))).toMatchObject({ email: to, role: 'sales_executive' });

    const { uid, error } = await accept(inv.token, to);
    expect(error).toBeNull();
    expect(sql(`select role, organization_id from public.organization_memberships where user_id = '${uid}'`)).toEqual([`sales_executive\t${orgId}`]);
    expect(sql(`select category from public.professional_profiles where user_id = '${uid}'`)).toEqual(['developer']);
    // Single use.
    expect(await ok(anon().rpc('invitation_preview', { p_token: inv.token }))).toBeNull();
  });

  it('resending issues a new link and the old one stops working; revoking ends it', async () => {
    const inv = (await ok(
      ADMIN.rpc('admin_create_invitation', {
        p_email: email('re'),
        p_display_name: 'Re Envío',
        p_organization_id: CARRASCO,
        p_role: 'agent',
        p_category: 'real_estate_agent',
      }),
    )) as Mail;
    const again = (await ok(ADMIN.rpc('reissue_invitation', { p_id: inv.id }))) as Mail;
    expect(again.token).not.toBe(inv.token);
    expect(await ok(anon().rpc('invitation_preview', { p_token: inv.token }))).toBeNull();
    expect(await ok(anon().rpc('invitation_preview', { p_token: again.token }))).toBeTruthy();
    await ok(ADMIN.rpc('revoke_invitation', { p_id: inv.id }));
    expect(await ok(anon().rpc('invitation_preview', { p_token: again.token }))).toBeNull();
  });

  it('an inactive organization blocks its members and its invitations', async () => {
    const orgId = (await ok(ADMIN.rpc('admin_save_organization', org({ p_name: `Org Pausa ${tag()}`, p_kind: 'developer' })))) as string;
    const to = email('pause');
    const inv = (await ok(
      ADMIN.rpc('admin_create_invitation', { p_email: to, p_display_name: 'Pau Sada', p_organization_id: orgId, p_role: 'agent', p_category: 'developer' }),
    )) as Mail;
    const pending = (await ok(
      ADMIN.rpc('admin_create_invitation', {
        p_email: email('pend'),
        p_display_name: 'Pen Diente',
        p_organization_id: orgId,
        p_role: 'agent',
        p_category: 'developer',
      }),
    )) as Mail;
    await accept(inv.token, to);
    const member = anon();
    await ok(member.auth.signInWithPassword({ email: to, password: 'Invitada-2026x' }));
    await ok(member.rpc('search_demands', {}));
    const demandId = (await ok(
      member.rpc('create_demand', { p_property_type: 'house', p_city: 'Montevideo', p_neighborhood: 'Prado', p_budget_max: 300000 }),
    )) as string;
    const visible = async () => ((await ok(B.rpc('search_demands', { p_limit: 100 }))) as { id: string }[]).some((r) => r.id === demandId);
    expect(await visible()).toBe(true);

    await ok(ADMIN.rpc('admin_save_organization', org({ p_id: orgId, p_name: 'Org Pausa', p_kind: 'developer', p_status: 'inactive' })));
    await failsWith(member.rpc('search_demands', {}), 'account_inactive');
    // Its members' demands leave discovery and stop accepting proposals.
    expect(await visible()).toBe(false);
    await failsWith(
      B.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Tengo una casa en Prado.', p_idempotency_key: uuid() }),
      /demand_not_active|not_found/,
    );
    expect(await ok(anon().rpc('invitation_preview', { p_token: pending.token }))).toBeNull();
    expect((await accept(pending.token, email('late'))).error?.message).toBe('invitation_invalid');
  });

  it('moves a user to another organization and role, and grants super admin', async () => {
    const agentId = await userId(AGENT);
    await ok(
      ADMIN.rpc('admin_update_member', {
        p_user_id: agentId,
        p_display_name: 'Ana Ferreira',
        p_category: 'real_estate_agent',
        p_organization_id: CARRASCO,
        p_role: 'sales_executive',
      }),
    );
    expect(sql(`select role from public.organization_memberships where user_id = '${agentId}'`)).toEqual(['sales_executive']);
    await ok(
      ADMIN.rpc('admin_update_member', {
        p_user_id: agentId,
        p_display_name: 'Ana Ferreira',
        p_category: 'real_estate_agent',
        p_organization_id: CARRASCO,
        p_role: 'agent',
      }),
    );

    await ok(ADMIN.rpc('admin_set_platform_admin', { p_user_id: agentId, p_enabled: true }));
    await ok(AGENT.rpc('admin_list_organizations', {}));
    await ok(ADMIN.rpc('admin_set_platform_admin', { p_user_id: agentId, p_enabled: false }));
    await failsWith(AGENT.rpc('admin_list_organizations', {}), /forbidden|not_found/);
  });

  it('a super admin cannot remove their own access', async () => {
    await failsWith(ADMIN.rpc('admin_set_platform_admin', { p_user_id: await userId(ADMIN), p_enabled: false }), 'forbidden');
  });
});

describe('org admin: their own team only', () => {
  it('sees their organization and nobody else’s', async () => {
    const team = (await ok(ORG_ADMIN.rpc('org_team'))) as Team;
    expect(team.organization.id).toBe(CARRASCO);
    expect(team.members.every((m) => m.email.endsWith('@carrasco-living.test') || m.email.endsWith('@int.test'))).toBe(true);
  });

  it('invites into their own organization only', async () => {
    const inv = (await ok(
      ORG_ADMIN.rpc('org_create_invitation', { p_email: email('team'), p_display_name: 'Nuevo Agente', p_role: 'agent', p_category: 'real_estate_agent' }),
    )) as Mail;
    expect(sql(`select organization_id from public.invitations where id = '${inv.id}'`)).toEqual([CARRASCO]);
    await ok(ORG_ADMIN.rpc('revoke_invitation', { p_id: inv.id }));
  });

  it('cannot manage another organization’s invitations or members', async () => {
    const other = (await ok(
      ADMIN.rpc('admin_create_invitation', {
        p_email: email('other'),
        p_display_name: 'Otra Org',
        p_organization_id: '0a000000-0000-4000-8000-000000000002',
        p_role: 'agent',
        p_category: 'developer',
      }),
    )) as Mail;
    await failsWith(ORG_ADMIN.rpc('revoke_invitation', { p_id: other.id }), /not_found|forbidden/);
    await failsWith(ORG_ADMIN.rpc('reissue_invitation', { p_id: other.id }), /not_found|forbidden/);
    await failsWith(ORG_ADMIN.rpc('org_set_member', { p_user_id: await userId(B), p_role: 'agent', p_status: 'suspended' }), 'not_found');
    await ok(ADMIN.rpc('revoke_invitation', { p_id: other.id }));
  });

  it('changes a member’s role and status, but never their own', async () => {
    const agentId = await userId(AGENT);
    await ok(ORG_ADMIN.rpc('org_set_member', { p_user_id: agentId, p_role: 'sales_executive', p_status: 'active' }));
    expect(sql(`select role from public.organization_memberships where user_id = '${agentId}'`)).toEqual(['sales_executive']);
    await ok(ORG_ADMIN.rpc('org_set_member', { p_user_id: agentId, p_role: 'agent', p_status: 'active' }));
    await failsWith(ORG_ADMIN.rpc('org_set_member', { p_user_id: await userId(ORG_ADMIN), p_role: 'agent', p_status: 'active' }), 'forbidden');
  });

  it('cannot change a platform super admin who belongs to their organization', async () => {
    const agentId = await userId(AGENT);
    await ok(ADMIN.rpc('admin_set_platform_admin', { p_user_id: agentId, p_enabled: true }));
    try {
      await failsWith(ORG_ADMIN.rpc('org_set_member', { p_user_id: agentId, p_role: 'agent', p_status: 'suspended' }), 'forbidden');
    } finally {
      await ok(ADMIN.rpc('admin_set_platform_admin', { p_user_id: agentId, p_enabled: false }));
    }
  });

  it('cannot use super admin functions', async () => {
    await failsWith(ORG_ADMIN.rpc('admin_list_users', {}), /forbidden|not_found/);
    await failsWith(ORG_ADMIN.rpc('admin_save_organization', org({ p_name: 'Nueva', p_kind: 'agency' })), /forbidden|not_found/);
  });
});

describe('agents and sales executives', () => {
  it('cannot see or manage the team', async () => {
    await failsWith(AGENT.rpc('org_team'), /forbidden|not_found/);
    await failsWith(
      AGENT.rpc('org_create_invitation', { p_email: email('x'), p_display_name: 'No Puedo', p_role: 'agent', p_category: 'real_estate_agent' }),
      /forbidden|not_found/,
    );
    await failsWith(AGENT.rpc('org_set_member', { p_user_id: uuid(), p_role: 'agent', p_status: 'active' }), /forbidden|not_found/);
  });
});
