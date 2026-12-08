/**
 * Free-text privacy screening. `containsContactInfo` mirrors app.contains_contact_info()
 * in SQL, which blocks the write server-side. `privacyFindings` adds softer warnings
 * (possible personal names) that are shown but never block.
 *
 * Heuristics cannot guarantee detection. Obfuscated numbers ("cero nueve nueve…") and
 * names are not reliably detectable; see docs/SECURITY.md §Residual privacy risks.
 */

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/i;
const MESSAGING_LINK = /(wa\.me|whatsapp\.com|t\.me)\//i;
const INTL_PHONE = /\+\s?[0-9][0-9 -]{7,}[0-9]/;
const UY_MOBILE = /(^|[^0-9.,])0?9[0-9][ -]?[0-9]{3}[ -]?[0-9]{3}([^0-9.,]|$)/;
const LONG_DIGITS = /(^|[^0-9.,])[0-9]{8,}([^0-9.,]|$)/;

export type PrivacyFindingKind = 'email' | 'phone' | 'messaging_link' | 'possible_name';
export interface PrivacyFinding {
  kind: PrivacyFindingKind;
  blocking: boolean;
}

export function containsContactInfo(text: string | null | undefined): boolean {
  if (!text) return false;
  return EMAIL.test(text) || MESSAGING_LINK.test(text) || INTL_PHONE.test(text) || UY_MOBILE.test(text) || LONG_DIGITS.test(text);
}

// Title or relationship words followed by a capitalised word: "Sr. Pérez", "cliente Juan".
const POSSIBLE_NAME = /\b(sr|sra|srta|dr|dra|señor|señora|cliente|clienta|mr|mrs|ms|client|senhor|senhora)\.?\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+/u;

export function privacyFindings(text: string | null | undefined): PrivacyFinding[] {
  if (!text) return [];
  const out: PrivacyFinding[] = [];
  if (EMAIL.test(text)) out.push({ kind: 'email', blocking: true });
  if (MESSAGING_LINK.test(text)) out.push({ kind: 'messaging_link', blocking: true });
  if (INTL_PHONE.test(text) || UY_MOBILE.test(text) || LONG_DIGITS.test(text)) out.push({ kind: 'phone', blocking: true });
  if (POSSIBLE_NAME.test(text)) out.push({ kind: 'possible_name', blocking: false });
  return out;
}
