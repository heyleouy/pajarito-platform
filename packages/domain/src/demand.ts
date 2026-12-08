/**
 * Demand input contract. Parses untrusted form data at the boundary into the exact
 * argument shape of the create_demand / update_demand RPCs. The database re-validates.
 */
import { z } from 'zod';
import { containsContactInfo } from './privacy';
import { CURRENCIES, DEMAND_PURPOSES, DEVELOPMENT_STAGES, PROPERTY_TYPES } from './taxonomy';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: 'too_long' })
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** Accepts "300000", "300.000", "300,000", "USD 300 000" → 300000. Empty → null. */
export const money = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return null;
    const digits = String(v).replace(/[^0-9]/g, '');
    return digits === '' ? null : Number(digits);
  },
  z.number().int().positive({ message: 'invalid_budget' }).max(999_999_999, { message: 'invalid_budget' }).nullable(),
);

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === '' || v === undefined ? null : v), z.enum(values).nullable());

const noContact = (v: string | null) => !containsContactInfo(v);

export const demandInput = z
  .object({
    property_type: z.enum(PROPERTY_TYPES, { message: 'required' }),
    city: z.string().trim().min(2, { message: 'required' }).max(80).refine(noContact, { message: 'contact_info_detected' }),
    neighborhood: z.string().trim().min(2, { message: 'required' }).max(80).refine(noContact, { message: 'contact_info_detected' }),
    budget_min: money,
    budget_max: money.refine((v) => v !== null, { message: 'required' }),
    currency: z.enum(CURRENCIES).default('USD'),
    bedrooms_min: z.preprocess((v) => (v === '' || v === undefined || v === null ? null : Number(v)), z.number().int().min(0).max(10).nullable()),
    purpose: optionalEnum(DEMAND_PURPOSES),
    development_stage: optionalEnum(DEVELOPMENT_STAGES),
    requirements: optionalText(1000).refine((v) => noContact(v), { message: 'contact_info_detected' }),
  })
  .superRefine((d, ctx) => {
    if (d.budget_max !== null && d.budget_min !== null && d.budget_min > d.budget_max) {
      ctx.addIssue({ code: 'custom', path: ['budget_min'], message: 'budget_order' });
    }
  });

export type DemandInput = z.infer<typeof demandInput>;

/** Maps validated input to RPC parameter names (p_*). */
export function toDemandRpcArgs(d: DemandInput) {
  return {
    p_property_type: d.property_type,
    p_city: d.city,
    p_neighborhood: d.neighborhood,
    p_budget_min: d.budget_min,
    p_budget_max: d.budget_max,
    p_currency: d.currency,
    p_bedrooms_min: d.bedrooms_min,
    p_purpose: d.purpose,
    p_development_stage: d.development_stage,
    p_requirements: d.requirements,
  };
}

export const proposalInput = z.object({
  message: z
    .string()
    .trim()
    .min(10, { message: 'too_short' })
    .max(800, { message: 'too_long' })
    .refine((v) => !containsContactInfo(v), { message: 'contact_info_detected' }),
  idempotency_key: z.uuid({ message: 'validation' }),
});

export const responseInput = z.object({
  kind: z.enum(['interest', 'decline']),
  message: z
    .string()
    .trim()
    .min(2, { message: 'too_short' })
    .max(800, { message: 'too_long' })
    .refine((v) => !containsContactInfo(v), { message: 'contact_info_detected' }),
});

/** Flattens Zod issues into { field: messageKey } for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
