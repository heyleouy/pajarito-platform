/**
 * Transactional email templates in the "Liquid Glass · Azul" look.
 * Mail clients ignore backdrop-filter, so the glass card becomes a solid navy card with a hairline border.
 * Table layout and inline styles throughout. Dark is the default; a `prefers-color-scheme: light` block restyles
 * the same markup through classes for clients that support it (Apple Mail, Gmail apps, iOS Mail).
 * Pure functions: no env access. The invitation uses the app's i18n; the Supabase Auth templates
 * (recovery, magic link) are fixed es-UY copy rendered from the same layout (see scripts/render-mail-previews.ts).
 */
import { createT } from '@pajarito/domain/i18n';
import { formatDate, type Locale, type OrgRole } from '@pajarito/domain';

export const MAIL_ASSET_BASE = 'https://pajarito.uy';
export const MAIL_LOGO_PATH = '/mail/logo-tile.png';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Azul tokens (pajarito-design-system `themes`), flattened to solid values email clients render. */
const dark = {
  page: '#060D1A',
  card: '#0D1729',
  border: '#22304D',
  raised: '#13203A',
  text: '#EAF0FA',
  muted: '#AAB9D1',
  subtle: '#8696B2',
  accent: '#82B4FF',
  onAccent: '#06142B',
  link: '#82B4FF',
};
const light = {
  page: '#EDF2F9',
  card: '#FFFFFF',
  border: '#D3DCEA',
  raised: '#F4F7FC',
  text: '#0B1628',
  muted: '#3A4A63',
  subtle: '#56657D',
  accent: '#184EA6',
  onAccent: '#FFFFFF',
  link: '#1D5BC0',
};

const HEADING_FONT = "Manrope,'Segoe UI',Helvetica,Arial,'PingFang SC','Microsoft YaHei',sans-serif";
const BODY_FONT = "Inter,'Segoe UI',Helvetica,Arial,'PingFang SC','Microsoft YaHei',sans-serif";

export interface MailLayout {
  lang: string;
  title: string;
  paragraphs: string[];
  /** One-time code shown large instead of a button (magic link). */
  code?: string;
  cta?: { label: string; href: string };
  notes: string[];
  /** Plain link under the button for clients that block it. Wraps on any width. */
  fallback?: { label: string; href: string };
  slogan: string;
}

export interface RenderedMail {
  subject: string;
  html: string;
  text: string;
}

const STYLE = `
  :root { color-scheme: dark light; supported-color-schemes: dark light; }
  html, body { height: 100%; }
  a { text-decoration: none; }
  @media (max-width: 600px) {
    .wrap { padding: 20px 12px !important; }
    .pad { padding: 28px 22px !important; }
    .h1 { font-size: 24px !important; line-height: 30px !important; }
    .code { font-size: 28px !important; letter-spacing: 6px !important; }
  }
  @media (prefers-color-scheme: light) {
    .page { background-color: ${light.page} !important; background-image: none !important; }
    .card { background-color: ${light.card} !important; border-color: ${light.border} !important; }
    .raised { background-color: ${light.raised} !important; border-color: ${light.border} !important; }
    .tx { color: ${light.text} !important; }
    .mu { color: ${light.muted} !important; }
    .sb { color: ${light.subtle} !important; }
    .lk { color: ${light.link} !important; }
    .btn { background-color: ${light.accent} !important; }
    .btn a { color: ${light.onAccent} !important; }
    .rule { border-top-color: ${light.border} !important; }
  }
`;

function logoRow(): string {
  const src = `${MAIL_ASSET_BASE}${MAIL_LOGO_PATH}`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="44" height="44" bgcolor="${dark.accent}" style="width:44px;height:44px;background-color:${dark.accent};border-radius:13px;line-height:0;font-size:0">
<img src="${src}" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0;border-radius:13px">
</td>
<td style="padding-left:12px;font-family:${HEADING_FONT};font-size:22px;line-height:28px;font-weight:800;letter-spacing:-0.3px;color:${dark.text}" class="tx">pajarito</td>
</tr></table>`;
}

/** Pill CTA. Table button for every client, VML round rect so Outlook (Word engine) keeps the pill. */
function button(label: string, href: string): string {
  const width = Math.max(200, Math.round(label.length * 10 + 72));
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 28px"><tr>
<td align="center" bgcolor="${dark.accent}" class="btn" style="background-color:${dark.accent};border-radius:999px">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${esc(href)}" style="height:50px;v-text-anchor:middle;width:${width}px" arcsize="50%" stroke="f" fillcolor="${dark.accent}"><w:anchorlock/><center style="color:${dark.onAccent};font-family:Arial,sans-serif;font-size:16px;font-weight:bold">${esc(label)}</center></v:roundrect><![endif]-->
<!--[if !mso]><!--><a href="${esc(href)}" target="_blank" style="display:inline-block;padding:15px 36px;border-radius:999px;font-family:${BODY_FONT};font-size:16px;line-height:20px;font-weight:700;color:${dark.onAccent};text-decoration:none">${esc(label)}</a><!--<![endif]-->
</td></tr></table>`;
}

export function renderLayout(c: MailLayout): string {
  const para = (s: string, extra = '') =>
    `<p class="tx" style="margin:0 0 16px;font-family:${BODY_FONT};font-size:16px;line-height:25px;color:${dark.text};${extra}">${esc(s)}</p>`;
  const note = (s: string) => `<p class="mu" style="margin:0 0 8px;font-family:${BODY_FONT};font-size:13px;line-height:20px;color:${dark.muted}">${esc(s)}</p>`;
  const code = c.code
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 24px"><tr><td align="center" bgcolor="${dark.raised}" class="raised" style="background-color:${dark.raised};border:1px solid ${dark.border};border-radius:16px;padding:18px 12px"><span class="code lk" style="font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:34px;line-height:40px;font-weight:700;letter-spacing:8px;color:${dark.accent}">${esc(c.code)}</span></td></tr></table>`
    : '';
  const fallback = c.fallback
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:20px"><tr><td class="rule" style="border-top:1px solid ${dark.border};padding-top:18px">
<p class="sb" style="margin:0 0 6px;font-family:${BODY_FONT};font-size:12px;line-height:18px;color:${dark.subtle}">${esc(c.fallback.label)}</p>
<a class="lk" href="${esc(c.fallback.href)}" target="_blank" style="font-family:${BODY_FONT};font-size:12px;line-height:18px;color:${dark.link};word-break:break-all;overflow-wrap:anywhere;text-decoration:underline">${esc(c.fallback.href)}</a>
</td></tr></table>`
    : '';
  const bg = `background-color:${dark.page};background-image:radial-gradient(ellipse 80% 50% at 90% 0%,rgba(70,130,255,0.26),rgba(70,130,255,0) 70%),linear-gradient(180deg,#0B1A38 0%,${dark.page} 60%)`;
  return `<!doctype html>
<html lang="${esc(c.lang)}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>${esc(c.title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>${STYLE}</style>
</head>
<body class="page" bgcolor="${dark.page}" style="margin:0;padding:0;width:100%;${bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(c.paragraphs[0] ?? c.title)}</div>
<table role="presentation" class="page" width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${dark.page}" style="height:100%;${bg}"><tr><td class="wrap" valign="top" align="center" style="padding:40px 16px">
<!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px">${logoRow()}</td></tr>
<tr><td class="card pad" bgcolor="${dark.card}" style="background-color:${dark.card};border:1px solid ${dark.border};border-radius:28px;padding:36px 36px 32px">
<h1 class="h1 tx" style="margin:0 0 18px;font-family:${HEADING_FONT};font-size:28px;line-height:34px;font-weight:800;letter-spacing:-0.4px;color:${dark.text}">${esc(c.title)}</h1>
${c.paragraphs.map((p) => para(p)).join('\n')}
${code}${c.cta ? button(c.cta.label, c.cta.href) : ''}
${c.notes.map(note).join('\n')}
${fallback}
</td></tr>
<tr><td align="center" class="sb" style="padding:24px 12px 0;font-family:${BODY_FONT};font-size:12px;line-height:18px;color:${dark.subtle}">${esc(c.slogan)}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>
`;
}

export function renderText(c: MailLayout): string {
  const parts = [c.title, '', ...c.paragraphs.flatMap((p) => [p, ''])];
  if (c.code) parts.push(c.code, '');
  if (c.cta) parts.push(`${c.cta.label}: ${c.cta.href}`, '');
  if (c.notes.length) parts.push(...c.notes, '');
  parts.push('--', c.slogan);
  return parts.join('\n') + '\n';
}

export interface InvitationMailInput {
  link: string;
  display_name: string;
  role: OrgRole;
  organization_name: string;
  expires_at: string;
}

export function renderInvitationMail(inv: InvitationMailInput, locale: Locale): RenderedMail {
  const t = createT(locale);
  const vars = { name: inv.display_name, organization: inv.organization_name, role: t(`taxonomy.orgRole.${inv.role}`) };
  const layout: MailLayout = {
    lang: locale,
    title: t('mail.invitation.title'),
    paragraphs: [t('mail.invitation.greeting', vars), t('mail.invitation.body', vars)],
    cta: { label: t('mail.invitation.cta'), href: inv.link },
    notes: [t('mail.invitation.expires', { date: formatDate(inv.expires_at, locale) }), t('mail.invitation.ignore')],
    fallback: { label: t('mail.invitation.fallback'), href: inv.link },
    slogan: t('brand.slogan'),
  };
  return { subject: t('mail.invitation.subject', vars), html: renderLayout(layout), text: renderText(layout) };
}

/**
 * Supabase Auth mail. Supabase fills the Go template variables, so links and codes are placeholders here.
 * Auth mail is es-UY only, the default market. Supabase sends HTML only, so there is no text part.
 * `kind` picks the config.toml table: `[auth.email.template.<key>]` or `[auth.email.notification.<key>]`.
 */
const SLOGAN_ES = createT('es-UY')('brand.slogan');
const URL_VAR = '{{ .ConfirmationURL }}';
/** Recovery verifies the token hash on our own /auth/confirm, so the link works on any device (no PKCE cookie). */
const RECOVERY_URL = '{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery';
const FALLBACK_ES = 'Si el botón no funciona, copiá este enlace en tu navegador:';
const IGNORE_ES = 'Si no lo pediste, ignorá este mensaje.';
const SECURITY_ES = 'Si no fuiste vos, escribile ahora al equipo de pajarito para proteger tu cuenta.';

export type SupabaseMailKind = 'template' | 'notification';

export interface SupabaseMail {
  kind: SupabaseMailKind;
  subject: string;
  layout: MailLayout;
  /** Whether config.toml turns it on. Notifications are off in Supabase by default. */
  enabled: boolean;
}

const linkMail = (kind: 'template', subject: string, title: string, intro: string, cta: string, notes: string[], href = URL_VAR): SupabaseMail => ({
  kind,
  subject,
  enabled: true,
  layout: {
    lang: 'es-UY',
    title,
    paragraphs: [intro],
    cta: { label: cta, href },
    notes,
    fallback: { label: FALLBACK_ES, href },
    slogan: SLOGAN_ES,
  },
});

const notice = (subject: string, title: string, paragraphs: string[], enabled: boolean): SupabaseMail => ({
  kind: 'notification',
  subject,
  enabled,
  layout: { lang: 'es-UY', title, paragraphs, notes: [SECURITY_ES], slogan: SLOGAN_ES },
});

export const supabaseMails = {
  recovery: linkMail(
    'template',
    'Restablecé tu contraseña de pajarito',
    'Restablecé tu contraseña',
    'Recibimos un pedido para restablecer la contraseña de tu cuenta de pajarito. Tocá el botón para elegir una nueva.',
    'Elegir nueva contraseña',
    ['El enlace vence en 60 minutos y sirve una sola vez.', 'Si no lo pediste, ignorá este mensaje: tu contraseña actual sigue funcionando.'],
    RECOVERY_URL,
  ),
  magic_link: {
    kind: 'template',
    subject: 'Tu código de acceso a pajarito',
    enabled: true,
    layout: {
      lang: 'es-UY',
      title: 'Tu código de acceso',
      paragraphs: ['Tu código para ingresar es:'],
      code: '{{ .Token }}',
      notes: ['Vence en 60 minutos y sirve una sola vez.', 'Si no lo pediste, ignorá este mensaje: nadie puede entrar sin el código.'],
      slogan: SLOGAN_ES,
    },
  },
  confirmation: linkMail(
    'template',
    'Confirmá tu email en pajarito',
    'Confirmá tu email',
    'Para terminar de crear tu cuenta de pajarito, confirmá que este email es tuyo.',
    'Confirmar email',
    ['El enlace sirve una sola vez.', IGNORE_ES],
  ),
  invite: linkMail(
    'template',
    'Te invitaron a pajarito',
    'Te invitaron a pajarito',
    'Te invitaron a sumarte a pajarito, la red privada de profesionales inmobiliarios. Aceptá la invitación para crear tu cuenta.',
    'Aceptar invitación',
    ['El enlace sirve una sola vez.', 'Si no esperabas esta invitación, ignorá este mensaje.'],
  ),
  email_change: linkMail(
    'template',
    'Confirmá tu nuevo email en pajarito',
    'Confirmá tu nuevo email',
    'Pediste cambiar el email de tu cuenta de pajarito de {{ .Email }} a {{ .NewEmail }}. Confirmá el cambio con el botón.',
    'Confirmar cambio de email',
    ['El enlace sirve una sola vez.', 'Si no pediste este cambio, ignorá este mensaje: tu email actual sigue igual.'],
  ),
  reauthentication: {
    kind: 'template',
    subject: 'Tu código de verificación de pajarito',
    enabled: true,
    layout: {
      lang: 'es-UY',
      title: 'Confirmá que sos vos',
      paragraphs: ['Para continuar con este cambio en tu cuenta, ingresá este código:'],
      code: '{{ .Token }}',
      notes: ['Vence en 60 minutos y sirve una sola vez.', 'Si no lo pediste, ignorá este mensaje y considerá cambiar tu contraseña.'],
      slogan: SLOGAN_ES,
    },
  },
  password_changed: notice(
    'Tu contraseña de pajarito cambió',
    'Cambiaste tu contraseña',
    ['La contraseña de tu cuenta de pajarito ({{ .Email }}) se cambió hace un momento.'],
    true,
  ),
  email_changed: notice(
    'El email de tu cuenta de pajarito cambió',
    'Cambió el email de tu cuenta',
    ['El email de tu cuenta de pajarito pasó de {{ .OldEmail }} a {{ .Email }}.'],
    true,
  ),
  phone_changed: notice(
    'El teléfono de tu cuenta de pajarito cambió',
    'Cambió el teléfono de tu cuenta',
    ['El teléfono de tu cuenta de pajarito pasó de {{ .OldPhone }} a {{ .Phone }}.'],
    false,
  ),
  identity_linked: notice(
    'Se vinculó un método de ingreso a tu cuenta',
    'Nuevo método de ingreso',
    ['Se vinculó {{ .Provider }} a tu cuenta de pajarito ({{ .Email }}).'],
    false,
  ),
  identity_unlinked: notice(
    'Se desvinculó un método de ingreso de tu cuenta',
    'Método de ingreso desvinculado',
    ['Se desvinculó {{ .Provider }} de tu cuenta de pajarito ({{ .Email }}).'],
    false,
  ),
  mfa_factor_enrolled: notice(
    'Agregaste un factor de verificación a tu cuenta',
    'Nuevo factor de verificación',
    ['Se agregó un factor de verificación ({{ .FactorType }}) a tu cuenta de pajarito ({{ .Email }}).'],
    false,
  ),
  mfa_factor_unenrolled: notice(
    'Quitaste un factor de verificación de tu cuenta',
    'Factor de verificación quitado',
    ['Se quitó un factor de verificación ({{ .FactorType }}) de tu cuenta de pajarito ({{ .Email }}).'],
    false,
  ),
} satisfies Record<string, SupabaseMail>;

export type SupabaseMailKey = keyof typeof supabaseMails;

/** Repo-relative file for a Supabase mail, as config.toml's `content_path` points at it. */
export const supabaseTemplatePath = (key: SupabaseMailKey): string =>
  `supabase/templates/${supabaseMails[key].kind === 'notification' ? `${key}_notification` : key}.html`;
