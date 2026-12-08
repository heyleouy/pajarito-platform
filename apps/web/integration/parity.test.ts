/** The database is the source of truth; the TypeScript domain must mirror it exactly. */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as domain from '@pajarito/domain';
import { containsContactInfo } from '@pajarito/domain/privacy';
import { sql } from './helpers';

const ENUMS: [string, readonly string[]][] = [
  ['professional_category', domain.PROFESSIONAL_CATEGORIES],
  ['organization_kind', domain.ORGANIZATION_KINDS],
  ['account_status', domain.ACCOUNT_STATUSES],
  ['property_type', domain.PROPERTY_TYPES],
  ['operation_type', domain.OPERATION_TYPES],
  ['demand_purpose', domain.DEMAND_PURPOSES],
  ['development_stage', domain.DEVELOPMENT_STAGES],
  ['demand_status', domain.DEMAND_STATUSES],
  ['proposal_status', domain.PROPOSAL_STATUSES],
  ['response_kind', domain.RESPONSE_KINDS],
  ['notification_kind', domain.NOTIFICATION_KINDS],
  ['invitation_status', domain.INVITATION_STATUSES],
  ['org_role', domain.ORG_ROLES],
  ['organization_status', domain.ORGANIZATION_STATUSES],
  ['report_status', domain.REPORT_STATUSES],
  ['report_reason', domain.REPORT_REASONS],
  ['locale_code', domain.LOCALES],
  ['theme_pref', domain.THEMES],
];

describe('enum parity (SQL ↔ TS)', () => {
  it.each(ENUMS)('%s', (name, ts) => {
    const db = sql(
      `select e.enumlabel from pg_enum e join pg_type t on t.oid = e.enumtypid join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typname = '${name}' order by e.enumsortorder`,
    );
    expect(db).toEqual([...ts]);
  });
});

const SAMPLES = [
  'Apartamento con terraza y garaje',
  'Presupuesto USD 300.000, 2 dormitorios',
  'Escribir a cliente@example.com',
  'Llamar al 099 123 456',
  'WhatsApp +598 99 123 456',
  'wa.me/59899123456',
  'Padrón 123456789',
  'Precio 1.250.000 negociable',
  'Teléfono 24001234',
  'Edificio de 12 pisos, año 2019',
  't.me/usuario',
  'Ref REQ-1042',
];

describe('privacy screening parity (SQL ↔ TS)', () => {
  it.each(SAMPLES)('%s', (text) => {
    const literal = `'${text.replace(/'/g, "''")}'`;
    const db = sql(`select app.contains_contact_info(${literal})`)[0] === 't';
    expect(containsContactInfo(text)).toBe(db);
  });
});

describe('state machine parity', () => {
  it('next_actor in SQL agrees with the TS machine for every seeded proposal', () => {
    const rows = sql(`select p.status, p.proposer_id, p.demand_owner_id,
        exists (select 1 from public.proposal_acceptances a where a.proposal_id = p.id and a.user_id = p.proposer_id),
        exists (select 1 from public.proposal_acceptances a where a.proposal_id = p.id and a.user_id = p.demand_owner_id),
        app.next_actor(p, p.proposer_id), app.next_actor(p, p.demand_owner_id)
      from public.proposals p`);
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) {
      const [status, , , accProposer, accOwner, sqlProposer, sqlOwner] = r.split('\t');
      const s = status as domain.ProposalStatus;
      expect(domain.nextActor({ status: s, role: 'proposer', acceptedByMe: accProposer === 't', acceptedByThem: accOwner === 't' })).toBe(sqlProposer);
      expect(domain.nextActor({ status: s, role: 'owner', acceptedByMe: accOwner === 't', acceptedByThem: accProposer === 't' })).toBe(sqlOwner);
    }
  });
});

describe('audit taxonomy (SQL ↔ TS)', () => {
  // Every `app.audit(actor, action, entity, ...)` call in the migrations must use a known action and entity,
  // so the admin audit log can always show a human label.
  const dir = resolve(import.meta.dirname, '../../../supabase/migrations');
  const calls = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .flatMap((f) => [...readFileSync(resolve(dir, f), 'utf8').matchAll(/app\.audit\(([^;]*?)\)\s*;/gs)].map((m) => m[1]!));
  const literals = calls.flatMap((c) => [...c.matchAll(/'([a-z_]+(?:\.[a-z_]+)?)'/g)].map((m) => m[1]!));
  // Dynamic actions built in SQL ('report.' || status, account.activated/suspended via case) are listed explicitly.
  const actions = new Set([...literals.filter((l) => l.includes('.') && !l.endsWith('.')), 'report.resolved', 'report.dismissed']);

  it('finds the audit calls', () => expect(calls.length).toBeGreaterThan(20));
  it.each([...actions].sort())('%s has a label', (a) => expect(domain.isAuditAction(a)).toBe(true));
  it('every entity type is known', () => {
    const entities = calls
      .map(
        (c) =>
          c
            .split(',')[2]
            ?.trim()
            .match(/^'([a-z_]+)'$/)?.[1],
      )
      .filter((e): e is string => Boolean(e));
    expect(entities.length).toBeGreaterThan(20);
    expect(entities.filter((e) => !domain.isAuditEntity(e))).toEqual([]);
  });
  it('every action already in the database is known', () => {
    expect(sql('select distinct action from public.audit_events').filter((a) => !domain.isAuditAction(a))).toEqual([]);
  });
});
