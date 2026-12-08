/** Stable error codes raised by the database (app.fail) or the server, mapped to i18n keys `errors.<code>`. */
export const ERROR_CODES = [
  'not_authenticated',
  'account_inactive',
  'forbidden',
  'not_found',
  'validation',
  'invalid_budget',
  'invalid_state',
  'contact_info_detected',
  'contact_required',
  'rate_limited',
  'demand_not_active',
  'own_demand',
  'duplicate_proposal',
  'invitation_invalid',
  'invitation_pending',
  'already_registered',
  'invalid_credentials',
  'weak_password',
  'csrf',
  'unknown',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** Extracts a known code from a PostgREST/Supabase error; anything else becomes 'unknown'. */
export function toErrorCode(err: unknown): ErrorCode {
  const msg = typeof err === 'object' && err !== null && 'message' in err ? String((err as { message: unknown }).message) : String(err);
  return (ERROR_CODES as readonly string[]).includes(msg) ? (msg as ErrorCode) : 'unknown';
}
