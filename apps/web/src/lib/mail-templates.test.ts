import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@pajarito/domain';
import { createT } from '@pajarito/domain/i18n';
import { renderInvitationMail, renderLayout, supabaseMails, supabaseTemplatePath, type SupabaseMailKey } from './mail-templates';

const root = resolve(__dirname, '../../../..');
const link = 'https://pajarito.uy/invite?token=abc%2Fdef&x=1';
const hostile = `Ana <script>alert("x")</script> & O'Neil`;
const input = { link, display_name: hostile, role: 'agent' as const, organization_name: 'Sosa & Cía', expires_at: '2026-12-23T12:00:00Z' };

describe('invitation mail', () => {
  it.each(LOCALES)('renders %s with the link, the escaped name and a text part', (locale) => {
    const t = createT(locale);
    const { subject, html, text } = renderInvitationMail(input, locale);
    expect(html).toContain(`href="https://pajarito.uy/invite?token=abc%2Fdef&#38;x=1"`);
    expect(html).toContain('Ana &#60;script&#62;alert(&#34;x&#34;)&#60;/script&#62; &#38; O&#39;Neil');
    expect(html).not.toContain('<script>');
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(t('mail.invitation.cta'));
    expect(html).toContain('color-scheme');
    expect(subject).toContain('Sosa & Cía');
    expect(text).toContain(link);
    expect(text).toContain(hostile);
  });
});

describe('supabase mail', () => {
  const keys = Object.keys(supabaseMails) as SupabaseMailKey[];
  const config = readFileSync(resolve(root, 'supabase/config.toml'), 'utf8');

  it.each(keys)('%s: committed file matches the renderer and config.toml wires it', (key) => {
    const mail = supabaseMails[key];
    const path = supabaseTemplatePath(key);
    expect(readFileSync(resolve(root, path), 'utf8')).toBe(renderLayout(mail.layout));
    const table = `[auth.email.${mail.kind}.${key}]`;
    const start = config.indexOf(table);
    expect(start, `${table} missing`).toBeGreaterThan(-1);
    const block = config.slice(start, config.indexOf('\n\n', start));
    expect(block).toContain(`subject = "${mail.subject}"`);
    const expected = mail.kind === 'notification' ? path.replace(/^supabase\//, '') : path;
    expect(block).toContain(`content_path = "./${expected}"`);
    if (mail.kind === 'notification') expect(block).toContain(`enabled = ${mail.enabled}`);
  });

  it('recovery links to /auth/confirm with the token hash, not the PKCE confirmation URL', () => {
    const html = renderLayout(supabaseMails.recovery.layout);
    expect(html).toContain('{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&#38;type=recovery');
    expect(html).not.toContain('{{ .ConfirmationURL }}');
  });
});
