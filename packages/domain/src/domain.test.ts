import { describe, expect, it } from 'vitest';
import {
  activeFilterCount,
  availableActions,
  containsContactInfo,
  groupByDay,
  demandInput,
  fieldErrors,
  formatBudget,
  formatMoney,
  lifecycleStep,
  matchesBedrooms,
  matchesBudget,
  nextActor,
  normalizeText,
  notificationFor,
  parseSearchParams,
  periodRange,
  privacyFindings,
  proposalInput,
  toErrorCode,
  toQueryString,
  toSearchRpcArgs,
  transition,
  type ProposalView,
} from './index';

const view = (over: Partial<ProposalView>): ProposalView => ({ status: 'proposal_sent', role: 'owner', acceptedByMe: false, acceptedByThem: false, ...over });

describe('demand validation', () => {
  const base = { property_type: 'apartment', city: 'Montevideo', neighborhood: 'Parque Miramar', budget_max: '300.000', currency: 'USD' };

  it('accepts the mandatory scenario demand and normalizes formatted money', () => {
    const r = demandInput.parse({ ...base, bedrooms_min: '2', purpose: 'residence', development_stage: '', budget_min: '', requirements: '' });
    expect(r).toMatchObject({ budget_max: 300000, budget_min: null, bedrooms_min: 2, purpose: 'residence', development_stage: null, requirements: null });
  });

  it('allows every optional field to be omitted', () => {
    expect(demandInput.safeParse(base).success).toBe(true);
  });

  it('requires property type, neighborhood and a maximum budget', () => {
    const r = demandInput.safeParse({ city: 'Montevideo', neighborhood: '', budget_max: '' });
    expect(r.success).toBe(false);
    expect(fieldErrors(r.error!)).toMatchObject({ property_type: 'required', neighborhood: 'required', budget_max: 'required' });
  });

  it('rejects a minimum above the maximum', () => {
    const r = demandInput.safeParse({ ...base, budget_min: '400000' });
    expect(fieldErrors(r.error!)).toEqual({ budget_min: 'budget_order' });
  });

  it('rejects contact data in requirements', () => {
    const r = demandInput.safeParse({ ...base, requirements: 'Llamar al 099 123 456' });
    expect(fieldErrors(r.error!)).toEqual({ requirements: 'contact_info_detected' });
  });

  it('rejects rental or unknown operation values by construction (no field accepts them)', () => {
    const r = demandInput.safeParse({ ...base, property_type: 'rental' });
    expect(r.success).toBe(false);
  });
});

describe('privacy screening', () => {
  it.each([
    'escribime a juan.perez@gmail.com',
    'Cel 099 123 456',
    '099123456',
    '+598 99 123 456',
    'tel 26001234',
    'https://wa.me/59899123456',
    'whatsapp.com/send?phone=1',
  ])('flags contact data: %s', (s) => expect(containsContactInfo(s)).toBe(true));

  it.each([
    'Presupuesto USD 300.000',
    'Entre 250.000 y 320.000',
    'USD 1.200.000 - 1.500.000',
    'Entrega 2028, piso 9, 3 dormitorios',
    'Edificio de 6 unidades',
    '',
  ])('does not flag ordinary property text: %s', (s) => expect(containsContactInfo(s)).toBe(false));

  it('warns (without blocking) on possible personal names', () => {
    expect(privacyFindings('Mi cliente Juan busca algo cerca')).toEqual([{ kind: 'possible_name', blocking: false }]);
    expect(privacyFindings('Busco en Pocitos')).toEqual([]);
  });

  it('validates proposal messages with the same rule', () => {
    const key = '3f9a1c1e-0b6f-4a43-9c9b-1c4d2b9d6a01';
    expect(proposalInput.safeParse({ message: 'Tengo una propiedad que coincide.', idempotency_key: key }).success).toBe(true);
    expect(proposalInput.safeParse({ message: 'Llamame al 099 123 456 y lo vemos', idempotency_key: key }).success).toBe(false);
    expect(proposalInput.safeParse({ message: 'corto', idempotency_key: key }).success).toBe(false);
  });
});

describe('search normalization and filters', () => {
  it('normalizes accents, case and whitespace', () => {
    expect(normalizeText('  Malvín   NORTE ')).toBe('malvin norte');
  });

  it('parses untrusted params, dropping unknown values and swapping inverted budgets', () => {
    const f = parseSearchParams(
      new URLSearchParams(
        'q=terraza&hood=Parque%20Miramar&type=apartment&type=castle&min=400000&max=200.000&beds=2&purpose=residence&period=7d&scope=bogus&page=-3',
      ),
    );
    expect(f).toMatchObject({
      q: 'terraza',
      hood: ['Parque Miramar'],
      type: ['apartment'],
      min: 200000,
      max: 400000,
      beds: 2,
      purpose: ['residence'],
      period: '7d',
      scope: 'active',
      page: 1,
    });
    expect(activeFilterCount(f)).toBe(6);
  });

  it('round-trips to a canonical query string', () => {
    const f = parseSearchParams(new URLSearchParams('hood=Pocitos&beds=4&scope=historical'));
    expect(toQueryString(f)).toBe('?hood=Pocitos&beds=4&scope=historical');
    expect(toQueryString(f, { page: 2 })).toBe('?hood=Pocitos&beds=4&scope=historical&page=2');
    expect(parseSearchParams(new URLSearchParams(toQueryString(f).slice(1)))).toEqual(f);
  });

  it('falls back to recent sort when relevance has no query', () => {
    expect(parseSearchParams(new URLSearchParams('sort=relevance')).sort).toBe('recent');
  });
});

describe('date filtering', () => {
  const now = new Date('2026-12-03T21:00:00Z');
  it.each([
    ['24h', 24],
    ['48h', 48],
    ['7d', 168],
  ] as const)('%s starts %i hours before now', (period, hours) => {
    const r = periodRange({ period, from: null, to: null }, now);
    expect(r.from!.getTime()).toBe(now.getTime() - hours * 3_600_000);
    expect(r.to).toBeNull();
  });

  it('custom ranges are whole Montevideo calendar days, independent of the server zone', () => {
    const r = periodRange({ period: 'custom', from: '2026-11-01', to: '2026-11-30' }, now);
    expect(r.from!.toISOString()).toBe('2026-11-01T03:00:00.000Z');
    expect(r.to!.toISOString()).toBe('2026-12-01T03:00:00.000Z');
  });

  it('ignores custom dates unless the period is custom', () => {
    const f = parseSearchParams(new URLSearchParams('period=24h&from=2026-01-01'));
    expect(f.from).toBeNull();
  });

  it('maps filters to search_demands arguments', () => {
    const f = parseSearchParams(new URLSearchParams('hood=Parque Miramar&max=300000&page=2'));
    expect(toSearchRpcArgs(f, now)).toMatchObject({
      p_neighborhoods: ['Parque Miramar'],
      p_budget_max: 300000,
      p_currency: 'USD',
      p_offset: 12,
      p_limit: 12,
      p_published_from: null,
    });
  });
});

describe('budget and bedroom filtering', () => {
  it('matches when the demand range overlaps the filter range', () => {
    const d = { budget_min: 250000, budget_max: 300000 };
    expect(matchesBudget(d, 280000, 350000)).toBe(true);
    expect(matchesBudget(d, 310000, null)).toBe(false);
    expect(matchesBudget(d, null, 240000)).toBe(false);
    expect(matchesBudget({ budget_min: null, budget_max: 300000 }, null, 300000)).toBe(true);
    expect(matchesBudget({ budget_min: null, budget_max: 300000 }, null, 299999)).toBe(false);
  });

  it('treats 4 as "4 or more" and excludes unspecified bedrooms when filtering', () => {
    expect(matchesBedrooms(2, 2)).toBe(true);
    expect(matchesBedrooms(3, 2)).toBe(false);
    expect(matchesBedrooms(5, 4)).toBe(true);
    expect(matchesBedrooms(null, 2)).toBe(false);
    expect(matchesBedrooms(null, null)).toBe(true);
  });
});

describe('proposal state machine and permissions', () => {
  it('lets only the demand owner respond to a new proposal', () => {
    expect(availableActions(view({ role: 'owner' }))).toEqual(['respond_interest', 'respond_decline']);
    expect(availableActions(view({ role: 'proposer' }))).toEqual(['withdraw']);
  });

  it('requires interest before anyone can accept', () => {
    expect(() => transition(view({ role: 'proposer' }), 'accept')).toThrow(/invalid_state/);
    expect(() => transition(view({ role: 'owner' }), 'accept')).toThrow(/invalid_state/);
  });

  it('reaches a match only after both parties accept, in either order', () => {
    const afterInterest = transition(view({ role: 'owner' }), 'respond_interest');
    expect(afterInterest).toBe('interest_confirmed');
    expect(transition(view({ status: afterInterest, role: 'proposer' }), 'accept')).toBe('awaiting_acceptance');
    expect(transition(view({ status: 'awaiting_acceptance', role: 'owner', acceptedByThem: true }), 'accept')).toBe('matched');
    expect(transition(view({ status: 'interest_confirmed', role: 'owner' }), 'accept')).toBe('awaiting_acceptance');
    expect(transition(view({ status: 'awaiting_acceptance', role: 'proposer', acceptedByThem: true }), 'accept')).toBe('matched');
  });

  it('is idempotent for the party that already accepted (no second accept action)', () => {
    expect(availableActions(view({ status: 'awaiting_acceptance', role: 'proposer', acceptedByMe: true }))).toEqual(['withdraw']);
  });

  it('has no actions in terminal states', () => {
    for (const status of ['matched', 'declined', 'withdrawn', 'cancelled'] as const) {
      expect(availableActions(view({ status, role: 'owner' }))).toEqual([]);
      expect(availableActions(view({ status, role: 'proposer' }))).toEqual([]);
      expect(nextActor(view({ status }))).toBe('none');
    }
  });

  it('reports who acts next', () => {
    expect(nextActor(view({ role: 'owner' }))).toBe('me');
    expect(nextActor(view({ role: 'proposer' }))).toBe('them');
    expect(nextActor(view({ status: 'awaiting_acceptance', acceptedByMe: true }))).toBe('them');
    expect(nextActor(view({ status: 'awaiting_acceptance', acceptedByMe: false }))).toBe('me');
  });

  it('maps statuses to the four-step lifecycle', () => {
    expect(['proposal_sent', 'interest_confirmed', 'awaiting_acceptance', 'matched'].map((s) => lifecycleStep(s as never))).toEqual([0, 1, 2, 3]);
    expect(lifecycleStep('declined')).toBe(-1);
  });
});

describe('notification generation', () => {
  it('notifies the right party for each event', () => {
    expect(notificationFor({ type: 'submitted' })).toEqual([{ to: 'owner', kind: 'proposal_received' }]);
    expect(notificationFor({ type: 'respond_interest', actor: 'owner' })).toEqual([{ to: 'proposer', kind: 'proposal_response' }]);
    expect(notificationFor({ type: 'accept', actor: 'proposer', result: 'awaiting_acceptance' })).toEqual([{ to: 'owner', kind: 'acceptance_requested' }]);
    expect(notificationFor({ type: 'accept', actor: 'owner', result: 'matched' })).toHaveLength(2);
    expect(notificationFor({ type: 'respond_decline', actor: 'owner' })).toEqual([{ to: 'proposer', kind: 'proposal_declined' }]);
  });
});

describe('formatting and errors', () => {
  it('formats USD with locale separators', () => {
    expect(formatMoney(300000, 'USD', 'es-UY')).toBe('USD 300.000');
    expect(formatMoney(300000, 'USD', 'en-US')).toBe('USD 300,000');
    expect(formatBudget(250000, 300000, 'USD', 'es-UY', 'Hasta')).toBe('USD 250.000 – 300.000');
    expect(formatBudget(null, 300000, 'USD', 'es-UY', 'Hasta')).toBe('USD 300.000');
  });

  it('groups by calendar day in Uruguay time', () => {
    const now = new Date('2026-12-09T13:00:00Z');
    // 01:00 UTC is 22:00 of the previous day in Uruguay.
    const rows = ['2026-12-01T12:00:00Z', '2026-12-09T01:00:00Z', '2026-12-09T03:30:00Z', '2026-12-03T12:00:00Z', '2026-12-09T12:59:00Z'];
    expect(groupByDay(rows, (r) => r, now)).toEqual([
      { key: 'today', items: ['2026-12-09T03:30:00Z', '2026-12-09T12:59:00Z'] },
      { key: 'yesterday', items: ['2026-12-09T01:00:00Z'] },
      { key: 'week', items: ['2026-12-03T12:00:00Z'] },
      { key: 'earlier', items: ['2026-12-01T12:00:00Z'] },
    ]);
    expect(groupByDay([], (r) => r, now)).toEqual([]);
  });

  it('maps database error messages to stable codes', () => {
    expect(toErrorCode({ message: 'duplicate_proposal' })).toBe('duplicate_proposal');
    expect(toErrorCode({ message: 'relation "x" does not exist' })).toBe('unknown');
  });
});
