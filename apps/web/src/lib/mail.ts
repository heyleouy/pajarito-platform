/**
 * Outgoing mail over HTTP (works on Node and on Cloudflare Workers).
 * - RESEND_API_KEY set → Resend (pilot/production).
 * - Otherwise, locally → Mailpit's send API (MAIL_UI_URL); nothing leaves the machine.
 * Login codes and password resets are sent by Supabase Auth, not here.
 */
import { createT } from '@pajarito/domain/i18n';
import { formatDate, type Locale, type OrgRole } from '@pajarito/domain';
import { env, isLocal } from './env';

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

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function invitationLink(token: string): string {
  return new URL(`/invite?token=${encodeURIComponent(token)}`, env.APP_URL).toString();
}

export async function sendInvitation(inv: InvitationMail, locale: Locale): Promise<void> {
  const t = createT(locale);
  const link = invitationLink(inv.token);
  const vars = { name: inv.display_name, organization: inv.organization_name, role: t(`taxonomy.orgRole.${inv.role}`) };
  const lines = {
    greeting: t('mail.invitation.greeting', vars),
    body: t('mail.invitation.body', vars),
    expires: t('mail.invitation.expires', { date: formatDate(inv.expires_at, locale) }),
    ignore: t('mail.invitation.ignore'),
    fallback: t('mail.invitation.fallback'),
    cta: t('mail.invitation.cta'),
  };
  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;padding:24px;background:#111D2B;font-family:Inter,Arial,sans-serif;color:#E6EEF2">
<div style="max-width:520px;margin:0 auto;background:#1B2A3A;border:1px solid #2C3E50;border-radius:12px;padding:28px">
<p style="margin:0 0 4px;font-size:20px;font-weight:700">pajarito</p>
<p style="margin:0 0 20px;color:#9FB3C2;font-size:13px">${esc(t('brand.slogan'))}</p>
<p style="margin:0 0 12px">${esc(lines.greeting)}</p>
<p style="margin:0 0 20px;line-height:1.5">${esc(lines.body)}</p>
<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#79C9B4;color:#111D2B;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">${esc(lines.cta)}</a></p>
<p style="margin:0 0 8px;color:#9FB3C2;font-size:13px">${esc(lines.expires)}</p>
<p style="margin:0 0 16px;color:#9FB3C2;font-size:13px">${esc(lines.ignore)}</p>
<p style="margin:0;color:#9FB3C2;font-size:12px">${esc(lines.fallback)}<br><span style="word-break:break-all">${esc(link)}</span></p>
</div></body></html>`;
  const text = [lines.greeting, '', lines.body, '', `${lines.cta}: ${link}`, '', lines.expires, lines.ignore].join('\n');
  await sendMail({ to: inv.email, subject: t('mail.invitation.subject', vars), html, text });
}
