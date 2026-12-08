/** Row-level security, IDOR and privacy guarantees, exercised through the public API as real users. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { anon, as, failsWith, newDemand, ok, sql, uuid } from './helpers';

let A: SupabaseClient, B: SupabaseClient, C: SupabaseClient, ADMIN: SupabaseClient;
beforeAll(async () => {
  [A, B, C, ADMIN] = await Promise.all([as('a'), as('b'), as('c'), as('admin')]);
});

const TABLES = [
  'organizations',
  'professional_profiles',
  'organization_memberships',
  'professional_contacts',
  'platform_admins',
  'invitations',
  'demands',
  'proposals',
  'proposal_responses',
  'proposal_acceptances',
  'matches',
  'contact_exchanges',
  'notifications',
  'reports',
  'audit_events',
];

describe('anonymous access', () => {
  it.each(TABLES)('cannot read %s', async (table) => {
    const { data, error } = await anon().from(table).select('*').limit(1);
    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });
  it('cannot call user RPCs', async () => {
    await failsWith(anon().rpc('search_demands', {}), /permission denied|not_authenticated/);
  });
});

describe('direct table writes are not granted', () => {
  it('cannot insert a demand bypassing validation', async () => {
    const { error } = await A.from('demands').insert({ property_type: 'house', city: 'X', neighborhood: 'Y', budget_max: 1 });
    expect(error).not.toBeNull();
  });
  it('cannot update another field directly (e.g. status)', async () => {
    const { data } = await A.from('demands').update({ status: 'active' }).neq('id', uuid()).select('id');
    expect(data ?? []).toHaveLength(0);
  });
  it('cannot self-promote to admin', async () => {
    const me = (await A.auth.getUser()).data.user!.id;
    const { error } = await A.from('platform_admins').insert({ user_id: me });
    expect(error).not.toBeNull();
  });
});

describe('own-row visibility', () => {
  it('a professional only sees their own private contact row', async () => {
    const rows = await ok(C.from('professional_contacts').select('user_id'));
    const me = (await C.auth.getUser()).data.user!.id;
    expect(rows.length).toBe(1);
    expect(rows[0]!.user_id).toBe(me);
  });
  it('raw demand rows are limited to the owner (discovery goes through search_demands)', async () => {
    const me = (await C.auth.getUser()).data.user!.id;
    const rows = await ok(C.from('demands').select('owner_id'));
    expect(rows.every((r) => r.owner_id === me)).toBe(true);
  });
  it('search results never carry owner identity fields', async () => {
    const rows = (await ok(B.rpc('search_demands', { p_limit: 50 }))) as Record<string, unknown>[];
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) for (const k of ['owner_id', 'display_name', 'email', 'phone', 'whatsapp', 'organization']) expect(r).not.toHaveProperty(k);
  });
});

describe('proposal lifecycle, IDOR and contact disclosure', () => {
  let demandId = '';
  let proposalId = '';

  it('B proposes to A’s demand; idempotency key returns the same proposal', async () => {
    demandId = await newDemand(A);
    const key = uuid();
    proposalId = (await ok(
      B.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Tengo una opción que encaja con lo pedido.', p_idempotency_key: key }),
    )) as string;
    const again = await ok(
      B.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Tengo una opción que encaja con lo pedido.', p_idempotency_key: key }),
    );
    expect(again).toBe(proposalId);
    await failsWith(
      B.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Otra propuesta distinta para el mismo pedido.', p_idempotency_key: uuid() }),
      'duplicate_proposal',
    );
  });

  it('contact data in messages is rejected by the database itself', async () => {
    await failsWith(
      C.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Escribime a test@example.com', p_idempotency_key: uuid() }),
      'contact_info_detected',
    );
    await failsWith(
      C.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Llamame al +598 99 123 456 hoy', p_idempotency_key: uuid() }),
      'contact_info_detected',
    );
  });

  it('owners cannot propose to themselves', async () => {
    await failsWith(
      A.rpc('submit_proposal', { p_demand_id: demandId, p_message: 'Me propongo a mí mismo, no debería.', p_idempotency_key: uuid() }),
      'own_demand',
    );
  });

  it('C cannot read, respond to, accept or withdraw the proposal (IDOR → not_found)', async () => {
    await failsWith(C.rpc('get_proposal', { p_id: proposalId }), 'not_found');
    await failsWith(C.rpc('respond_to_proposal', { p_proposal_id: proposalId, p_kind: 'interest', p_message: 'hola' }), 'not_found');
    await failsWith(C.rpc('accept_proposal', { p_proposal_id: proposalId }), 'not_found');
    await failsWith(C.rpc('withdraw_proposal', { p_proposal_id: proposalId }), 'not_found');
    const list = (await ok(C.rpc('list_proposals', { p_box: 'all', p_group: 'all' }))) as { id: string }[];
    expect(list.map((p) => p.id)).not.toContain(proposalId);
  });

  it('before the match, each side sees the other only by category', async () => {
    const pa = (await ok(A.rpc('get_proposal', { p_id: proposalId }))) as { counterpart: Record<string, unknown> };
    expect(Object.keys(pa.counterpart)).toEqual(['category']);
  });

  it('only the owner can respond; the proposer cannot accept before interest', async () => {
    await failsWith(
      B.rpc('respond_to_proposal', { p_proposal_id: proposalId, p_kind: 'interest', p_message: 'yo mismo' }),
      /invalid_state|forbidden|not_found/,
    );
    await failsWith(B.rpc('accept_proposal', { p_proposal_id: proposalId }), 'invalid_state');
    await ok(A.rpc('respond_to_proposal', { p_proposal_id: proposalId, p_kind: 'interest', p_message: 'Nos interesa.' }));
  });

  it('concurrent acceptance by both parties creates exactly one match', async () => {
    const results = await Promise.all([A.rpc('accept_proposal', { p_proposal_id: proposalId }), B.rpc('accept_proposal', { p_proposal_id: proposalId })]);
    for (const r of results) expect(r.error).toBeNull();
    expect(sql(`select count(*) from public.matches where proposal_id = '${proposalId}'`)).toEqual(['1']);
    expect(sql(`select count(*) from public.contact_exchanges x join public.matches m on m.id = x.match_id where m.proposal_id = '${proposalId}'`)).toEqual([
      '1',
    ]);
    expect(sql(`select status from public.proposals where id = '${proposalId}'`)).toEqual(['matched']);
    // Retrying is idempotent.
    const again = (await ok(A.rpc('accept_proposal', { p_proposal_id: proposalId }))) as { status: string };
    expect(again.status).toBe('matched');
  });

  it('after the match, A and B see each other’s contact; C and the admin do not', async () => {
    const matchId = sql(`select id from public.matches where proposal_id = '${proposalId}'`)[0]!;
    const fromA = (await ok(A.rpc('get_connection', { p_match_id: matchId }))) as { counterpart: { display_name: string; phone: string | null } };
    const fromB = (await ok(B.rpc('get_connection', { p_match_id: matchId }))) as { counterpart: { display_name: string } };
    expect(fromA.counterpart.display_name).toBe('Diego Ferrer');
    expect(fromB.counterpart.display_name).toBe('Martina Ríos');
    await failsWith(C.rpc('get_connection', { p_match_id: matchId }), 'not_found');
    await failsWith(ADMIN.rpc('get_connection', { p_match_id: matchId }), 'not_found');
    expect(Number(sql(`select count(*) from public.audit_events where action = 'contact.disclosed' and entity_id = '${matchId}'`)[0])).toBe(2);
  });
});

describe('closing a demand', () => {
  it('cancels open proposals and rejects new ones', async () => {
    const d = await newDemand(A, { p_neighborhood: 'Buceo' });
    const p = (await ok(B.rpc('submit_proposal', { p_demand_id: d, p_message: 'Propuesta que quedará cancelada.', p_idempotency_key: uuid() }))) as string;
    await ok(A.rpc('close_demand', { p_id: d }));
    expect(sql(`select status from public.proposals where id = '${p}'`)).toEqual(['cancelled']);
    await failsWith(
      C.rpc('submit_proposal', { p_demand_id: d, p_message: 'Llego tarde a este pedido cerrado.', p_idempotency_key: uuid() }),
      'demand_not_active',
    );
  });
  it('only the owner can close', async () => {
    const d = await newDemand(A, { p_neighborhood: 'Cordón' });
    await failsWith(B.rpc('close_demand', { p_id: d }), 'not_found');
  });
});

describe('administration', () => {
  it('admin RPCs are refused to professionals', async () => {
    await failsWith(A.rpc('admin_list_users', {}), /forbidden|not_found/);
    await failsWith(A.rpc('admin_metrics', {}), /forbidden|not_found/);
    await failsWith(A.rpc('admin_list_organizations', {}), /forbidden|not_found/);
    await failsWith(
      A.rpc('admin_save_organization', { p_id: null, p_name: 'Org pirata', p_kind: 'agency', p_city: null, p_status: null }),
      /forbidden|not_found/,
    );
  });
  it('suspended accounts cannot act, and reactivation restores access', async () => {
    const cId = (await C.auth.getUser()).data.user!.id;
    await ok(ADMIN.rpc('admin_set_account_status', { p_user_id: cId, p_status: 'suspended' }));
    await failsWith(C.rpc('search_demands', {}), 'account_inactive');
    await ok(ADMIN.rpc('admin_set_account_status', { p_user_id: cId, p_status: 'active' }));
    await ok(C.rpc('search_demands', {}));
  });
  it("a suspended owner's demands leave discovery and stop accepting proposals", async () => {
    const cId = (await C.auth.getUser()).data.user!.id;
    const id = await newDemand(C);
    const ids = async () => ((await ok(B.rpc('search_demands', { p_limit: 50 }))) as { id: string }[]).map((r) => r.id);
    expect(await ids()).toContain(id);
    await ok(ADMIN.rpc('admin_set_account_status', { p_user_id: cId, p_status: 'suspended' }));
    try {
      expect(await ids()).not.toContain(id);
      await failsWith(B.rpc('get_demand', { p_id: id }), 'not_found');
      await failsWith(
        B.rpc('submit_proposal', { p_demand_id: id, p_message: 'Tengo una opción que coincide.', p_idempotency_key: uuid() }),
        'demand_not_active',
      );
    } finally {
      await ok(ADMIN.rpc('admin_set_account_status', { p_user_id: cId, p_status: 'active' }));
      await ok(C.rpc('close_demand', { p_id: id }));
    }
  });
  it('profile names and cities are screened for contact data in the database', async () => {
    await failsWith(B.rpc('update_profile', { p_display_name: 'Diego diego@example.test', p_category: 'developer' }), 'contact_info_detected');
    await failsWith(
      B.rpc('update_profile', { p_display_name: 'Diego Ferrer', p_category: 'developer', p_city: 'llamar 099 123 456' }),
      'contact_info_detected',
    );
  });
});

describe('notifications carry identifiers only', () => {
  it('has no free-text or contact columns', () => {
    const cols = sql(`select column_name from information_schema.columns where table_schema = 'public' and table_name = 'notifications' order by 1`);
    expect(cols.some((c) => /message|text|body|email|phone|name/.test(c))).toBe(false);
  });
});
