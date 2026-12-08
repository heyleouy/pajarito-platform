/**
 * Typed wrappers around database RPCs. Each call runs as the signed-in user; the
 * database decides what the user may see or do. Errors surface as stable codes.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DemandPurpose,
  DemandStatus,
  DevelopmentStage,
  NotificationRow,
  ProfessionalCategory,
  PropertyType,
  ProposalStatus,
  ReportReason,
  ReportStatus,
  AccountStatus,
  OrganizationKind,
  OrganizationStatus,
  OrgRole,
} from '@pajarito/domain';
import type { InvitationMail } from './mail';
import { toErrorCode, type ErrorCode } from '@pajarito/domain';

export class DataError extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}

async function rpc<T>(db: SupabaseClient, fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new DataError(toErrorCode(error));
  return data as T;
}

export interface DemandCard {
  id: string;
  ref: number;
  property_type: PropertyType;
  city: string;
  neighborhood: string;
  budget_min: number | null;
  budget_max: number;
  currency: string;
  bedrooms_min: number | null;
  purpose: DemandPurpose | null;
  development_stage: DevelopmentStage | null;
  requirements: string | null;
  status: DemandStatus;
  published_at: string | null;
  closed_at: string | null;
  publisher_category: ProfessionalCategory;
  is_mine: boolean;
  proposal_count: number;
  my_proposal_status?: ProposalStatus | null;
  updated_at?: string;
  moderation_hidden?: boolean;
}

export interface DemandDetail extends DemandCard {
  operation: 'purchase';
  country_code: string;
  my_proposal: { id: string; status: ProposalStatus } | null;
  can_propose: boolean;
  proposal_breakdown?: Partial<Record<ProposalStatus, number>>;
}

export interface ProposalListRow {
  id: string;
  status: ProposalStatus;
  my_role: 'owner' | 'proposer';
  next_actor: 'me' | 'them' | 'none';
  message: string;
  created_at: string;
  updated_at: string;
  demand_id: string;
  demand_ref: number;
  property_type: PropertyType;
  neighborhood: string;
  city: string;
  budget_min: number | null;
  budget_max: number;
  currency: string;
  bedrooms_min: number | null;
  demand_status: DemandStatus;
  counterpart_category: ProfessionalCategory;
  counterpart_name: string | null;
  match_id: string | null;
}

export interface ProposalDetail {
  id: string;
  status: ProposalStatus;
  message: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  my_role: 'owner' | 'proposer';
  next_actor: 'me' | 'them' | 'none';
  demand: DemandCard;
  response: { kind: 'interest' | 'decline'; message: string; created_at: string } | null;
  accepted_by_me: boolean;
  accepted_by_them: boolean;
  counterpart: { category: ProfessionalCategory; display_name?: string; organization?: string | null };
  match_id: string | null;
}

export interface ConnectionRow {
  match_id: string;
  created_at: string;
  proposal_id: string;
  my_role: 'owner' | 'proposer';
  demand_id: string;
  demand_ref: number;
  property_type: PropertyType;
  neighborhood: string;
  budget_max: number;
  currency: string;
  counterpart_name: string;
  counterpart_category: ProfessionalCategory;
  counterpart_organization: string | null;
}

export interface ConnectionDetail {
  match_id: string;
  created_at: string;
  authorized_at: string;
  proposal_id: string;
  my_role: 'owner' | 'proposer';
  demand: DemandCard;
  counterpart: {
    display_name: string;
    category: ProfessionalCategory;
    headline: string | null;
    city: string | null;
    organization: string | null;
    organization_kind: OrganizationKind | null;
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
  };
}

export interface DashboardSummary {
  active_demands: number;
  draft_demands: number;
  received_open: number;
  sent_open: number;
  pending_actions: number;
  connections: number;
  unread_notifications: number;
  marketplace_active: number;
  marketplace_last_24h: number;
  is_admin: boolean;
}

export const db = {
  searchDemands: (c: SupabaseClient, args: Record<string, unknown>) => rpc<(DemandCard & { total_count: number })[]>(c, 'search_demands', args),
  neighborhoods: (c: SupabaseClient) => rpc<{ neighborhood: string; active_count: number }[]>(c, 'list_neighborhoods'),
  getDemand: (c: SupabaseClient, id: string) => rpc<DemandDetail>(c, 'get_demand', { p_id: id }),
  createDemand: (c: SupabaseClient, args: Record<string, unknown>) => rpc<string>(c, 'create_demand', args),
  updateDemand: (c: SupabaseClient, args: Record<string, unknown>) => rpc<void>(c, 'update_demand', args),
  publishDemand: (c: SupabaseClient, id: string) => rpc<void>(c, 'publish_demand', { p_id: id }),
  closeDemand: (c: SupabaseClient, id: string) => rpc<void>(c, 'close_demand', { p_id: id }),
  archiveDemand: (c: SupabaseClient, id: string) => rpc<void>(c, 'archive_demand', { p_id: id }),
  reportDemand: (c: SupabaseClient, id: string, reason: ReportReason, details: string | null) =>
    rpc<string>(c, 'report_demand', { p_demand_id: id, p_reason: reason, p_details: details }),

  submitProposal: (c: SupabaseClient, demandId: string, message: string, key: string) =>
    rpc<string>(c, 'submit_proposal', { p_demand_id: demandId, p_message: message, p_idempotency_key: key }),
  respond: (c: SupabaseClient, id: string, kind: 'interest' | 'decline', message: string) =>
    rpc<ProposalStatus>(c, 'respond_to_proposal', { p_proposal_id: id, p_kind: kind, p_message: message }),
  accept: (c: SupabaseClient, id: string) => rpc<{ status: ProposalStatus; match_id: string | null }>(c, 'accept_proposal', { p_proposal_id: id }),
  decline: (c: SupabaseClient, id: string) => rpc<void>(c, 'decline_proposal', { p_proposal_id: id }),
  withdraw: (c: SupabaseClient, id: string) => rpc<void>(c, 'withdraw_proposal', { p_proposal_id: id }),
  listProposals: (c: SupabaseClient, box: 'received' | 'sent' | 'all', group: 'open' | 'pending' | 'matched' | 'closed' | 'all') =>
    rpc<ProposalListRow[]>(c, 'list_proposals', { p_box: box, p_group: group }),
  getProposal: (c: SupabaseClient, id: string) => rpc<ProposalDetail>(c, 'get_proposal', { p_id: id }),

  listConnections: (c: SupabaseClient) => rpc<ConnectionRow[]>(c, 'list_connections'),
  getConnection: (c: SupabaseClient, id: string) => rpc<ConnectionDetail>(c, 'get_connection', { p_match_id: id }),
  dashboard: (c: SupabaseClient) => rpc<DashboardSummary>(c, 'dashboard_summary'),
  markRead: (c: SupabaseClient, ids: string[] | null) => rpc<number>(c, 'mark_notifications_read', { p_ids: ids }),

  /** Marks the viewer's unread notifications about one proposal as read (best effort). */
  async markProposalRead(c: SupabaseClient, proposalId: string): Promise<void> {
    const { data } = await c.from('notifications').select('id').eq('proposal_id', proposalId).is('read_at', null);
    if (data?.length) await c.rpc('mark_notifications_read', { p_ids: data.map((n) => n.id) });
  },

  async notifications(c: SupabaseClient, limit = 50): Promise<NotificationRow[]> {
    const { data, error } = await c
      .from('notifications')
      .select('id, kind, proposal_id, demand_ref, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new DataError(toErrorCode(error));
    return data as NotificationRow[];
  },

  async myDemands(c: SupabaseClient, statuses: DemandStatus[]): Promise<DemandCard[]> {
    const { data, error } = await c
      .from('demands')
      .select(
        'id, ref, property_type, city, neighborhood, budget_min, budget_max, currency, bedrooms_min, purpose, development_stage, requirements, status, published_at, closed_at, updated_at, moderation_hidden, proposals(count)',
      )
      .in('status', statuses)
      .order('updated_at', { ascending: false })
      .limit(200);
    if (error) throw new DataError(toErrorCode(error));
    return (data ?? []).map((d) => {
      const { proposals, ...rest } = d as typeof d & { proposals: { count: number }[] };
      return { ...rest, is_mine: true, publisher_category: 'real_estate_agency', proposal_count: proposals?.[0]?.count ?? 0 } as DemandCard;
    });
  },

  async myAccount(c: SupabaseClient, uid: string) {
    const [profile, contact, membership] = await Promise.all([
      c.from('professional_profiles').select('display_name, category, headline, city, locale, theme, organization_id').eq('user_id', uid).single(),
      c.from('professional_contacts').select('email, phone, whatsapp').eq('user_id', uid).maybeSingle(),
      c.from('organization_memberships').select('role, organizations(id, name, kind, city)').eq('user_id', uid).eq('is_primary', true).maybeSingle(),
    ]);
    if (profile.error) throw new DataError(toErrorCode(profile.error));
    const org = (membership.data?.organizations ?? null) as unknown as { id: string; name: string; kind: OrganizationKind; city: string | null } | null;
    return { profile: profile.data, contact: contact.data, organization: org, orgRole: (membership.data?.role ?? null) as OrgRole | null };
  },

  /** Org admins: their own organization's team. */
  team: {
    get: (c: SupabaseClient) => rpc<Team>(c, 'org_team'),
    setMember: (c: SupabaseClient, userId: string, role: OrgRole, status: AccountStatus) =>
      rpc<void>(c, 'org_set_member', { p_user_id: userId, p_role: role, p_status: status }),
    invite: (c: SupabaseClient, v: NewInvitation) =>
      rpc<InvitationMail>(c, 'org_create_invitation', {
        p_email: v.email,
        p_display_name: v.display_name,
        p_role: v.role,
        p_category: v.category,
        p_note: v.note,
      }),
  },

  /** Super admins (any invitation) and org admins (their organization's). */
  revokeInvitation: (c: SupabaseClient, id: string) => rpc<void>(c, 'revoke_invitation', { p_id: id }),
  reissueInvitation: (c: SupabaseClient, id: string) => rpc<InvitationMail>(c, 'reissue_invitation', { p_id: id }),

  admin: {
    metrics: (c: SupabaseClient) => rpc<AdminMetrics>(c, 'admin_metrics', { p_months: 6 }),
    users: (c: SupabaseClient, q: string | null, status: AccountStatus | null, orgId: string | null = null) =>
      rpc<AdminUser[]>(c, 'admin_list_users', { p_query: q, p_status: status, p_organization_id: orgId }),
    updateMember: (c: SupabaseClient, userId: string, v: { display_name: string; category: ProfessionalCategory; organization_id: string; role: OrgRole }) =>
      rpc<void>(c, 'admin_update_member', {
        p_user_id: userId,
        p_display_name: v.display_name,
        p_category: v.category,
        p_organization_id: v.organization_id,
        p_role: v.role,
      }),
    setPlatformAdmin: (c: SupabaseClient, userId: string, enabled: boolean) =>
      rpc<void>(c, 'admin_set_platform_admin', { p_user_id: userId, p_enabled: enabled }),
    organizations: (c: SupabaseClient, q: string | null) => rpc<AdminOrganization[]>(c, 'admin_list_organizations', { p_query: q }),
    organization: (c: SupabaseClient, id: string) => rpc<Team>(c, 'admin_get_organization', { p_id: id }),
    saveOrganization: (
      c: SupabaseClient,
      id: string | null,
      v: { name: string; kind: OrganizationKind; city: string | null; status: OrganizationStatus | null },
    ) => rpc<string>(c, 'admin_save_organization', { p_id: id, p_name: v.name, p_kind: v.kind, p_city: v.city, p_status: v.status }),
    setStatus: (c: SupabaseClient, id: string, status: AccountStatus) => rpc<void>(c, 'admin_set_account_status', { p_user_id: id, p_status: status }),
    invitations: (c: SupabaseClient, orgId: string | null = null) => rpc<AdminInvitation[]>(c, 'admin_list_invitations', { p_organization_id: orgId }),
    createInvitation: (c: SupabaseClient, v: NewInvitation & { organization_id: string }) =>
      rpc<InvitationMail>(c, 'admin_create_invitation', {
        p_email: v.email,
        p_display_name: v.display_name,
        p_organization_id: v.organization_id,
        p_role: v.role,
        p_category: v.category,
        p_note: v.note,
      }),
    reports: (c: SupabaseClient, status: ReportStatus | null) => rpc<AdminReport[]>(c, 'admin_list_reports', { p_status: status }),
    demands: (c: SupabaseClient, q: string | null, hidden: boolean | null) => rpc<AdminDemand[]>(c, 'admin_list_demands', { p_query: q, p_hidden: hidden }),
    setVisibility: (c: SupabaseClient, id: string, hidden: boolean, reason: string | null) =>
      rpc<void>(c, 'admin_set_demand_visibility', { p_demand_id: id, p_hidden: hidden, p_reason: reason }),
    resolveReport: (c: SupabaseClient, id: string, status: ReportStatus, note: string | null, hide: boolean) =>
      rpc<void>(c, 'admin_resolve_report', { p_id: id, p_status: status, p_note: note, p_hide_demand: hide }),
    audit: (c: SupabaseClient, action: string | null) => rpc<AdminAuditEvent[]>(c, 'admin_audit_events', { p_action: action, p_limit: 200 }),
  },
};

export interface AdminMetrics {
  totals: Record<string, number | null>;
  monthly: { month: string; published_demands: number; proposals: number; qualified_connections: number; active_professionals: number }[];
}
export interface NewInvitation {
  email: string;
  display_name: string;
  role: OrgRole;
  category: ProfessionalCategory;
  note: string | null;
}
export interface AdminOrganization {
  id: string;
  name: string;
  kind: OrganizationKind;
  city: string | null;
  status: OrganizationStatus;
  member_count: number;
  pending_invitations: number;
  created_at: string;
}
export interface TeamMember {
  user_id: string;
  display_name: string;
  email: string;
  category: ProfessionalCategory;
  role: OrgRole;
  status: AccountStatus;
  last_seen_at: string | null;
  is_platform_admin: boolean;
}
export interface PendingInvitation {
  id: string;
  email: string;
  display_name: string;
  role: OrgRole;
  category: ProfessionalCategory;
  expires_at: string;
  created_at: string;
}
export interface Team {
  organization: { id: string; name: string; kind: OrganizationKind; city: string | null; status: OrganizationStatus };
  members: TeamMember[];
  invitations: PendingInvitation[];
}
export interface AdminUser {
  user_id: string;
  display_name: string;
  category: ProfessionalCategory;
  organization_id: string | null;
  organization: string | null;
  org_role: OrgRole | null;
  email: string;
  status: AccountStatus;
  is_admin: boolean;
  last_seen_at: string | null;
  created_at: string;
  demand_count: number;
  proposal_count: number;
}
export interface AdminInvitation {
  id: string;
  email: string;
  display_name: string;
  organization_id: string;
  organization_name: string;
  role: OrgRole;
  category: ProfessionalCategory;
  status: 'pending' | 'accepted' | 'revoked';
  expired: boolean;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}
export interface AdminReport {
  id: string;
  demand_id: string;
  demand_ref: number;
  neighborhood: string;
  requirements: string | null;
  demand_hidden: boolean;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  created_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
}
export interface AdminDemand {
  id: string;
  ref: number;
  property_type: PropertyType;
  neighborhood: string;
  budget_max: number;
  currency: string;
  status: DemandStatus;
  moderation_hidden: boolean;
  moderation_reason: string | null;
  requirements: string | null;
  published_at: string | null;
  open_reports: number;
}
export interface AdminAuditEvent {
  id: number;
  actor_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
