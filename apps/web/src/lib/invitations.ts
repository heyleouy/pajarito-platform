/**
 * Invitation actions shared by /admin/organizations/[id], /admin/invitations and /app/team:
 * create (and email), resend (fresh token, old link stops working) and revoke.
 * The database decides who may do what; this only parses input and delivers the email.
 */
import { z } from 'zod';
import type { AstroCookies } from 'astro';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ORG_ROLES, PROFESSIONAL_CATEGORIES, containsContactInfo, fieldErrors, toErrorCode, type Locale } from '@pajarito/domain';
import { db, type NewInvitation } from './data';
import { flashError, setFlash } from './http';
import { invitationLink, sendInvitation, type InvitationMail } from './mail';
import { optional } from './forms';

export const inviteSchema = z.object({
  email: z.email('invalid_email').max(254),
  display_name: z
    .string()
    .trim()
    .min(2, 'too_short')
    .max(80)
    .refine((v) => !containsContactInfo(v), 'contact_info_detected'),
  role: z.enum(ORG_ROLES),
  category: z.enum(PROFESSIONAL_CATEGORIES),
  organization_id: optional(z.string().trim()),
  note: optional(
    z
      .string()
      .trim()
      .max(280)
      .transform((v) => v || null),
  ),
});

export interface InvitationOutcome {
  /** Set when the page should redirect (POST/redirect/GET). */
  redirect?: string;
  /** Email could not be sent: show this link once so it can be shared another way. */
  fallbackLink?: { email: string; link: string };
  errors?: Record<string, string>;
  formError?: string;
}

async function deliver(cookies: AstroCookies, inv: InvitationMail, locale: Locale, key: string, self: string): Promise<InvitationOutcome> {
  try {
    await sendInvitation(inv, locale);
    setFlash(cookies, { type: 'success', key, params: { email: inv.email } });
    return { redirect: self };
  } catch {
    return { fallbackLink: { email: inv.email, link: invitationLink(inv.token) } };
  }
}

/** Handles intents `invite`, `resend` and `revoke`. `create` scopes the invitation (any org vs own org). */
export async function handleInvitationIntent(
  ctx: { cookies: AstroCookies; supabase: SupabaseClient; locale: Locale; self: string },
  values: Record<string, string>,
  create: (v: NewInvitation & { organization_id: string | undefined }) => Promise<InvitationMail>,
): Promise<InvitationOutcome | null> {
  const { cookies, supabase, locale, self } = ctx;
  if (values.intent === 'revoke') {
    try {
      await db.revokeInvitation(supabase, values.id ?? '');
      setFlash(cookies, { type: 'success', key: 'inviteForm.revoked' });
    } catch (e) {
      flashError(cookies, e);
    }
    return { redirect: self };
  }
  if (values.intent === 'resend') {
    try {
      return await deliver(cookies, await db.reissueInvitation(supabase, values.id ?? ''), locale, 'inviteForm.resent', self);
    } catch (e) {
      flashError(cookies, e);
      return { redirect: self };
    }
  }
  if (values.intent === 'invite') {
    const parsed = inviteSchema.safeParse(values);
    if (!parsed.success) return { errors: fieldErrors(parsed.error) };
    try {
      const inv = await create({ ...parsed.data, email: parsed.data.email.toLowerCase(), organization_id: parsed.data.organization_id || undefined });
      return await deliver(cookies, inv, locale, 'inviteForm.sent', self);
    } catch (e) {
      return { formError: toErrorCode(e) };
    }
  }
  return null;
}
