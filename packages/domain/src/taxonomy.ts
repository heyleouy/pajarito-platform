/**
 * Controlled taxonomies. Each array mirrors a PostgreSQL enum in
 * supabase/migrations/20261203000100_schema.sql; an integration test asserts they match.
 */
export const PROFESSIONAL_CATEGORIES = ['real_estate_agent', 'real_estate_agency', 'developer', 'construction_company', 'architect', 'investor'] as const;
export type ProfessionalCategory = (typeof PROFESSIONAL_CATEGORIES)[number];

export const ORGANIZATION_KINDS = ['agency', 'developer', 'construction_company', 'architecture_studio', 'investment_group', 'independent'] as const;
export type OrganizationKind = (typeof ORGANIZATION_KINDS)[number];

export const ORGANIZATION_STATUSES = ['active', 'inactive'] as const;
export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

/** Role inside an organization. Platform super admins are separate (platform_admins). */
export const ORG_ROLES = ['org_admin', 'agent', 'sales_executive'] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

/** The professional category shown before a match, suggested from the organization's kind when inviting. */
export const DEFAULT_CATEGORY_BY_KIND: Record<OrganizationKind, ProfessionalCategory> = {
  agency: 'real_estate_agency',
  developer: 'developer',
  construction_company: 'construction_company',
  architecture_studio: 'architect',
  investment_group: 'investor',
  independent: 'real_estate_agent',
};

export const PROPERTY_TYPES = ['apartment', 'house', 'land', 'office', 'commercial', 'building', 'other'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

/** Purchase is the only confirmed operation type. Rental is out of scope until confirmed. */
export const OPERATION_TYPES = ['purchase'] as const;
export type OperationType = (typeof OPERATION_TYPES)[number];

export const DEMAND_PURPOSES = ['residence', 'investment', 'either'] as const;
export type DemandPurpose = (typeof DEMAND_PURPOSES)[number];

export const DEVELOPMENT_STAGES = ['pre_construction', 'under_construction', 'ready', 'any'] as const;
export type DevelopmentStage = (typeof DEVELOPMENT_STAGES)[number];

export const DEMAND_STATUSES = ['draft', 'active', 'closed', 'archived'] as const;
export type DemandStatus = (typeof DEMAND_STATUSES)[number];

export const PROPOSAL_STATUSES = ['proposal_sent', 'interest_confirmed', 'awaiting_acceptance', 'matched', 'declined', 'withdrawn', 'cancelled'] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const RESPONSE_KINDS = ['interest', 'decline'] as const;
export type ResponseKind = (typeof RESPONSE_KINDS)[number];

export const NOTIFICATION_KINDS = [
  'proposal_received',
  'proposal_response',
  'acceptance_requested',
  'connection_accepted',
  'proposal_declined',
  'proposal_withdrawn',
  'proposal_cancelled',
] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const REPORT_REASONS = ['client_personal_data', 'contact_info', 'spam', 'inappropriate', 'duplicate', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const ACCOUNT_STATUSES = ['active', 'suspended'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const INVITATION_STATUSES = ['pending', 'accepted', 'revoked'] as const;

export const LOCALES = ['es-UY', 'en-US', 'pt-BR', 'zh-CN'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es-UY';

export const THEMES = ['system', 'dark', 'light'] as const;
export type ThemePref = (typeof THEMES)[number];

/** Currencies offered in forms. Stored as ISO 4217; USD is the pilot default. */
export const CURRENCIES = ['USD', 'UYU'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const DEFAULT_CURRENCY: Currency = 'USD';

/** Suggested locations for the Montevideo pilot. Free text is still accepted. */
export const PILOT_CITY = 'Montevideo';
export const SUGGESTED_NEIGHBORHOODS = [
  'Buceo',
  'Carrasco',
  'Ciudad Vieja',
  'Cordón',
  'Malvín',
  'Parque Batlle',
  'Parque Miramar',
  'Pocitos',
  'Punta Carretas',
  'Punta Gorda',
] as const;

/** Bedroom choices in forms and filters; 4 means "4 or more". */
export const BEDROOM_CHOICES = [1, 2, 3, 4] as const;

/**
 * Audit event names written by `app.audit(...)` in the database (`entity.verb`).
 * The integration parity test fails if a migration writes an action missing here,
 * so every event has a human label (`taxonomy.auditAction.*`).
 */
export const AUDIT_ACTIONS = [
  'account.activated',
  'account.suspended',
  'admin.granted',
  'admin.revoked',
  'contact.authorized',
  'contact.disclosed',
  'contact.updated',
  'demand.archived',
  'demand.closed',
  'demand.drafted',
  'demand.hidden',
  'demand.published',
  'demand.restored',
  'demand.updated',
  'invitation.accepted',
  'invitation.created',
  'invitation.reissued',
  'invitation.revoked',
  'match.created',
  'member.updated',
  'organization.created',
  'organization.updated',
  'profile.updated',
  'proposal.accepted',
  'proposal.declined',
  'proposal.responded',
  'proposal.submitted',
  'proposal.withdrawn',
  'report.created',
  'report.dismissed',
  'report.resolved',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export const isAuditAction = (v: string): v is AuditAction => (AUDIT_ACTIONS as readonly string[]).includes(v);

export const AUDIT_ENTITIES = ['demand', 'invitation', 'match', 'organization', 'profile', 'proposal', 'report'] as const;
export type AuditEntity = (typeof AUDIT_ENTITIES)[number];
export const isAuditEntity = (v: string): v is AuditEntity => (AUDIT_ENTITIES as readonly string[]).includes(v);
