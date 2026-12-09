/**
 * Outgoing mail over HTTP (works on Node and on Cloudflare Workers).
 * - RESEND_API_KEY set → Resend (pilot/production).
 * - Otherwise, locally → Mailpit's send API (MAIL_UI_URL); nothing leaves the machine.
 * Login codes and password resets are sent by Supabase Auth, not here.
 */
import type { Locale, OrgRole } from '@pajarito/domain';
import { env, isLocal } from './env';
import { renderInvitationMail } from './mail-templates';

interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function parseFrom(from: string): { name?: string; email: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m?.[2] ? { name: m[1] || undefined, email: m[2] } : { email: from.trim() };
}

export async function sendMail(mail: Mail): Promise<void> {
  if (env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
    });
    if (!res.ok) throw new Error(`resend ${res.status}`);
    return;
  }
  if (isLocal && env.MAIL_UI_URL) {
    const from = parseFrom(env.MAIL_FROM);
    const res = await fetch(new URL('/api/v1/send', env.MAIL_UI_URL), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ From: { Email: from.email, Name: from.name }, To: [{ Email: mail.to }], Subject: mail.subject, HTML: mail.html, Text: mail.text }),
    });
    if (!res.ok) throw new Error(`mailpit ${res.status}`);
    return;
  }
  throw new Error('mail_not_configured');
}

export interface InvitationMail {
  token: string;
  email: string;
  display_name: string;
  role: OrgRole;
  organization_name: string;
  expires_at: string;
}

export function invitationLink(token: string): string {
  return new URL(`/invite?token=${encodeURIComponent(token)}`, env.APP_URL).toString();
}

export async function sendInvitation(inv: InvitationMail, locale: Locale): Promise<void> {
  const mail = renderInvitationMail({ ...inv, link: invitationLink(inv.token) }, locale);
  await sendMail({ to: inv.email, ...mail });
}
