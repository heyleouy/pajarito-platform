# UI variant: Liquid Glass · Azul

Branch `ui/liquid-glass` (platform and design system). A clean, minimal re-skin in Apple's Liquid Glass language, with demands as tiles instead of rows and the Azul theme. Same routes, forms, RPCs, permissions and i18n as `main`; only markup and CSS changed.

## Source

- Tool: Magic Patterns OS project `pJxDERTi8tYm5ZPXmQEntn` (theme Azul, frames "Page 1", "Design System").
- Local read-only copy: `pajarito-master-workspace/design-sources/magicpatterns-liquid-glass/` (`INDEX.md`, `code/shared/theme.css`, `ui.tsx`, `AppShell.tsx`, `PublicShell.tsx`, `DemandCard.tsx`, `DemandDetail.tsx`, `Overlays.tsx`, frame files, `renders/`).
- The source is React, Tailwind and framer-motion. None of those enter the platform. The look is rebuilt with Astro, plain CSS and the design-system tokens.

## Screens

The source covers all screens, so none is adapted from a different language.

| Source frame                                                                        | pajarito route                                                                                              |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Público / Landing, Ingresar, Recuperar, Invitación, Páginas de sistema              | `/`, `/login`, `/forgot-password` + `/reset-password`, `/invite`, `/suspended`, `/404`, `/500`              |
| App / Inicio, Explorar, Mis pedidos, Propuestas, Conexiones, Notificaciones         | `/app`, `/app/discover`, `/app/my-demands`, `/app/proposals`, `/app/connections`, `/app/notifications`      |
| App / Detalle de pedido, Publicar pedido, Detalle de propuesta, Detalle de conexión | `/app/demands/[id]`, `/app/demands/new` + edit, `/app/proposals/[id]`, `/app/connections/[id]`              |
| App / Perfil, Configuración, Mi equipo                                              | `/app/profile`, `/app/settings`, `/app/team`                                                                |
| Admin / Resumen, Usuarios, Organizaciones, Invitaciones, Moderación, Auditoría      | `/admin`, `/admin/users`, `/admin/organizations`, `/admin/invitations`, `/admin/moderation`, `/admin/audit` |

## Tokens (Azul)

Defined in `pajarito-design-system/src/tokens.ts` (generates `--pj-*`). Roles keep their names; values change.

| Role                      | Dark                                    | Light                                   |
| ------------------------- | --------------------------------------- | --------------------------------------- |
| bg                        | `#060D1A`                               | `#EDF2F9`                               |
| surface                   | `#0D1729`                               | `#FFFFFF`                               |
| surfaceRaised             | `#1A2A48`                               | `#F4F7FC`                               |
| text / muted / subtle     | `#EAF0FA` / `#AAB9D1` / `#8696B2`       | `#0B1628` / `#3A4A63` / `#56657D`       |
| accent / onAccent         | `#82B4FF` / `#06142B`                   | `#184EA6` / `#FFFFFF`                   |
| accentText                | `#82B4FF`                               | `#1D5BC0`                               |
| ok / warn / danger / info | `#62D9A2` `#F4C46B` `#FF9A8A` `#6FD6E8` | `#0A7356` `#8A5A00` `#B3261E` `#0B6A80` |

New roles: `glass`, `glassStrong`, `glassSolid`, `glassEdge`, `glassHi`, `card`, `shadow`, `meshA/B/C`, and the property-type hues `tApartment`, `tHouse`, `tLand`, `tOffice`, `tCommercial`, `tBuilding`. Contrast tests cover text on `glassSolid` and each type hue on `surface`, in both themes.

- Typography: Manrope (display, numbers, wordmark), Inter (UI), Noto Sans SC (zh). The source's JetBrains Mono maps to the system mono stack (no package in the lockfile).
- Radius: sm 14 (controls), md 22 (cards), lg 28 (glass panels), xl 32 (auth card), pill. Sheets 30 top, tab bar 26.
- Motion: ease `cubic-bezier(0.23,1,0.32,1)`; 150 / 200 / 280 ms. Press scale .97, card hover lift 2px.
- Spacing: unchanged 4px scale.
- Shadows: `--pj-shadow` for cards; glass uses an inset top highlight plus a soft drop.

## Glass rules

- Glass (translucent fill, `backdrop-filter: blur(28px) saturate(170%)`, hairline edge, top highlight) on chrome only: sidebar and rail, top bar, tab bar, sticky action bars, drawer, sheet, dialogs, menus, toasts, public header, auth card, landing art.
- Content cards, tiles, tables and forms use `--pj-card` (about 86% opaque).
- The ambient background is CSS only: three radial gradients on `body::before`, two on `body::after`, fixed, slow drift.
- `prefers-reduced-transparency: reduce` and no `backdrop-filter` support: glass becomes `--pj-glass-solid`, content cards become `--pj-surface`. `prefers-reduced-motion: reduce` stops the drift and all transitions.
- All glass chrome tokens are derived in `src/glass.css` (`--pj-g-*`), so the fallback is one override of those variables.

## Components and layout

- Shell: floating glass sidebar (248 at ≥1280, 216 at 1024-1279, 76 rail at 768-1023). Publicar is the primary button under the brand. Top bar is transparent on desktop with a glass action capsule; on phones it is a glass capsule with brand, back, theme and bell. Mobile tab bar is a floating glass-strong capsule (68px) with a raised round Publicar button. Every nav destination stays a visible link at every width.
- Demand card: a tile in an auto-fill grid (min 300px). Type icon in a hue-tinted square (`--t` from `data-type`), title link (full title is the accessible name), ref and age, status badge, big budget in Manrope, facts, then a foot with "Cliente confidencial · category" and proposal count.
- Tabs are a pill segmented control; choice chips and filter chips fill with the accent when selected; buttons are pills; inputs 14px radius; the search field is a pill.
- Detail drawer: floating glass-strong panel inset 12px (a bottom sheet on phones). Dialogs are glass-strong.
- Facts on the demand detail are a borderless label/value grid. Brand mark is the supplied isotype (inverse in dark, monochrome in light) on an accent tile.

## Interaction patterns

Unchanged: `?selected=` drawer with Esc and backdrop close, `#filters-sheet` no-JS sheet, sentence-free filter chips, POST then flash cookie. No new scripts. No ⌘K palette (not in `main`).

## Mapping

| Source element                      | Implementation                                                              |
| ----------------------------------- | --------------------------------------------------------------------------- |
| `theme.css` variables               | `tokens.ts` roles, `src/css.ts` output (`--pj-*`)                           |
| `.glass`, `.glass-strong`, `.card`  | `src/glass.css` (`--pj-g-*`), `--pj-card`                                   |
| `.ambient`                          | `body.pj-body::before/::after` in `glass.css`                               |
| `AppShell` sidebar, rail, tab bar   | `src/shell.css`, `layouts/AppLayout.astro`                                  |
| `DemandCard`, `TypeMark`            | `components/DemandCard.astro`, `.pj-demand*` in `components.css`            |
| `DetailPanel`, `Dialog`, `Sheet`    | `.pj-drawer`, `.pj-dialog`, `.pj-sheet` (native `<dialog>`)                 |
| `PublicShell`, `AuthCard`           | `layouts/PublicLayout.astro`, `.pj-public__top`, `.pj-auth-card`            |
| `Segmented`, `Tabs`                 | `.pj-tabs`, `.pj-tab`                                                       |
| `Button`, `Badge`, `Chip`, `Notice` | `.pj-btn`, `.pj-badge`, `.pj-chip`, `.pj-notice`                            |
| `Select` chevron                    | `.pj-select` gradient chevron using `--pj-text-muted` (no hard-coded green) |

## Source defects not copied

Hard-coded `#84a39a` Select chevron; narrow name column on mobile Perfil; truncated names on mobile Mi equipo; clipped "Cerradas" tab on tablet (tabs wrap on phones and scroll on tablet); overflow of Conexiones and Detalle de conexión on tablet.

## Round 2: layout parity with the source

Fixed (compared with `renders/` at desktop, tablet and mobile):

- Explorar: header "Explorar" plus the source subtitle; no permanent filter pane; search pill, scope pills, "Filtros" button with the active count opening `#filters-sheet` (dialog on desktop, bottom sheet on phones); a row of property-type chips (links that set `type`); active filters as removable tokens plus "Limpiar todo"; count and sort; grid of 3 columns at 1280 and up, 2 from 768, 1 on phones. The visible "Buscar" button is `.pj-sr-only` (Enter submits).
- Demand tile: type label in its hue over the location, age at the top right, "desde X" or "hasta" over a large amount, icon facts (bedrooms, purpose, stage), foot with the mono REQ, "Confidencial" / "Tu pedido" / "Ya enviaste propuesta" / status text, and the proposal count. The full title stays the accessible name of the stretched link (`.pj-sr-only`); "Cliente confidencial · category" stays as `.pj-sr-only` text.
- Shell: sidebar is brand, "Publicar pedido", main nav (counter on Propuestas = pending actions from `dashboard_summary`, on Notificaciones = unread), a bottom group (Mi equipo for org admins, Perfil, Configuración, Administración for super admins), then the user row with sign-out. Top right glass capsule: "Buscar o REQ-####" link to Explorar's search (Cmd/Ctrl+K also jumps there), theme menu, bell.
- Inicio: date line and greeting, "Acciones pendientes" list with status badges and arrows, quick actions (Publicar pedido; Invitar colega for org admins, to Mi equipo), compact "Actividad reciente", "Nuevos en las últimas 24 h" with up to 3 tiles (the Discover search service with `period=24h`) and "Ver en Explorar".
- Mis pedidos and Propuestas: underline tabs, 3-column tile grid at 1280 and up, source lead texts.

Not replicated, with the reason:

- Type chips show no counts: no query returns counts per property type, and a per-type count would need a new RPC.
- Propuestas tabs show no counts, and Inicio no longer shows the four stat tiles or the "En la red" pulse card (the source has neither; the 24 h count moved into the "Nuevos" subtitle).
- Demand detail page: the source adds a "Cómo funciona una propuesta" stepper, "Pedidos similares" and "Copiar enlace"; these need new data or features. The detail keeps its facts, requirements and the proposal form in the side column.
- Landing: the source marketing copy, the stacked sample tiles in the hero and the three-step section differ from the shipped copy; copy changes are out of scope for a UI port. Hero art stays the isotype tile.
- Mis pedidos primary action keeps the label "Nuevo pedido".
- Admin, Perfil, Configuración, Conexiones, Notificaciones, Mi equipo, auth and error pages: restyled in round 1 with the shared tokens, glass and tile components; not re-laid out one by one beyond the shell. Admin was not captured in round 2 (see the report).

## Other items not replicated

- Framer-motion springs (layout-animated segmented indicator, staggered card entry): CSS transitions only, to keep the app free of JS animation.
- ⌘K is only a shortcut to Explorar's search field, not a command palette.
- Brand mark: the source draws its own bird on a blue square. The supplied brand-kit isotype is used unchanged on an accent tile.
- JetBrains Mono: system monospace stack.
- Design System "Fundamentos" and "Componentes" pages: not an app screen; the showcase site keeps documenting components.
- Liquid-glass refraction and specular effects beyond blur, saturate, edge and highlight.

## Round 3

Group 1, app detail screens (compared with `renders/` at 1440, 768 and 390):

- Detalle de pedido: matched, except as listed. Type mark tile, mono REQ plus status badge, large title, budget box ("desde X" / "hasta"), two-column facts, requirements, publisher footer, published date, "Cómo funciona una propuesta" stepper (static, new `demand.how.*` keys in all 4 locales). The proposal form stays inline in the side column (the source opens a dialog). Not replicated: "Pedidos similares" (needs a new query), "Copiar enlace" (needs JS), the top "Reportar pedido" link (the report `<details>` stays at the end of the side column).
- Publicar pedido: partly matched. Flat sections instead of one card each, privacy notice at the top, floating pill action bar. Not replicated: the left step checklist and the live preview tile (both need client-side state; the form works without JS).
- Propuestas: matched. Tile grid (3/2/1 columns) with role line, age, type mark, title, budget and mono REQ, quoted message, status badge and action text. Not replicated: tab counts other than "Requieren acción" (each count needs its own query).
- Detalle de propuesta: matched. Back link, "Para el pedido" card with facts, message bubbles, vertical "Estado" timeline card with the withdraw action. Not replicated: timestamps and sub-lines per timeline step (not stored per step), the "P-###" proposal number (no such field).
- Conexiones: matched. Tile grid with avatar, organization, demand sub-tile and connected date; does not overflow at 768. Not replicated: the "N profesionales" count in the lead.
- Detalle de conexión: partly matched. Centered hero with both avatars, demand pill, counterpart contact card. Not replicated: the "Vos" contact card (own contact data is not loaded) and copy-to-clipboard buttons (need JS); the title stays "Conexión aceptada" instead of "¡Hay match!" (no such copy).
- Shell: topbar breadcrumbs are hidden at every width (the source has none; detail pages carry their own back link).

Group 2, account screens (compared with `renders/` at 1440, 768 and 390):

- Notificaciones: matched. Centered 48rem column, "N sin leer" / "Todo leído" subtitle, ghost "Marcar todas como leídas", day groups (Hoy, Ayer, Esta semana, Antes; new `notifications.groups.*` and `notifications.allRead` keys in all 4 locales), toned round icon per kind, unread dot with `.pj-sr-only` text. Not replicated: separate title and body lines (a notification has one text), per-item mark-read click (needs a POST per item; the link opens the target and the page keeps "mark all").
- Perfil: partly matched. Hero card with avatar, name as h1, category badge, headline, organization and city; the name column is full width on mobile (source defect not copied). The four forms stay below it, always editable, in one centered column; the section links (Perfil profesional, Contacto privado, ...) are a chip row at every width. Not replicated: "Zonas de actividad" and the three stat counters (no zones field; counts need extra queries), "Ver como conexión", the read-only/edit toggle (forms work without JS).
- Configuración: partly matched. Centered column and chip row. Language and theme keep the existing no-JS form. Not replicated: "Reducir transparencia" switch (only a media query is supported), notification toggles (no preference storage), the inline password group (it lives in Perfil, Seguridad), the sign-out button (it is in the sidebar and in the mobile chip row).
- Mi equipo: matched. Header with "Invitar colega" anchor to the invite form, member rows with avatar, wrapping name and email (no truncation), role with shield for admins, status, last seen, inline role/status editing and save. Rows do not overflow at 768. Not replicated: Miembros/Invitaciones tabs with counts (needs JS; both sections stay on the page), the invite dialog (the form stays inline). The shared TeamMembers component also feeds the admin organization page, which now gets the same rows.
- Inicio: with 0 demands in the last 24 h the "Nuevos en las últimas 24 h" section is replaced by one line plus a link to Explorar (`dashboard.newEmpty`, 4 locales).

Group 3, public screens (compared with `renders/` at 1440, 768 and 390):

- Landing: partly matched. Glass header capsule at 1120 max width with "Red privada · solo por invitación" (new `landing.tagline`), language, theme and an "Ingresar" pill (hidden under 560px); hero with large headline, lead, CTAs and two stacked decorative sample tiles (fixed demo figures built from existing taxonomy keys, `aria-hidden` and `inert`); "Cómo funciona" (new `landing.howTitle`) with numbered circles; privacy card with accent icon tile; footer with brand and pilot line. Not replicated: the source marketing copy (kept shipped copy, so four steps instead of three, a hero without the "Solo por invitación" note, no three-point privacy list, "Tengo una invitación" kept as a second CTA), the eyebrow and slogan lines (dropped from the hero: the header tagline and footer carry that role), "© 2025" footer text.
- Ingresar: matched. The form sits directly on the glass card (no second card), tabs, forgot link, invitation-only note under a hairline. Not replicated: forgot link below the password field (stays in the label row), the busy/error/codeSent states are the shipped ones.
- Recuperar contraseña: partly matched. Single card, "Volver a ingresar" with arrow under a hairline, in the request, sent and reset states. Not replicated: the password rule checklist and repeat-password field (need JS and a new field), the "Abrir enlace (demo)" button.
- Aceptar invitación: partly matched. Single card, invitation details as a raised chip block, form fields, invalid-invitation state without the dashed box. Not replicated: city and category selects (they come from the invitation), the inviter avatar line, busy button state (no JS). The valid-token state could not be captured (no demo token); it reuses the same card styles.
- Páginas de sistema: matched for 404 and 500: left-aligned tone icon tile, mono "Error N" (new `errors.code`), large title, body, primary action (plus "Explorar" on 404 for signed-in users). Suspended uses the same layout with the sign-out button as its action (not captured, it needs a suspended account). Not replicated: "Escribir a soporte", the 500 incident ID and "Reintentar" (no such data or action).
- Public header: footer now appears on the landing page only (the source has none on auth and system pages).

Group 4, admin (compared with `renders/admin-*`; layout checked by code and a static mock only, see the capture note):

- Capture note: the live admin screens were not captured. The E2E admin fixture session was gone after the verify run restored the demo data, and re-seeding the test fixtures outside verify.sh was not allowed in this run. The admin pages were rebuilt from the source markup and checked for overflow with a static mock of their markup at 1440, 768 and 390 (the mock used the built CSS).
- Shell: inside `/admin` the sidebar shows the six admin destinations (Resumen, Organizaciones, Usuarios, Invitaciones, Moderación with the open-report count, Auditoría) and an "Admin" tag under the brand; the footer keeps "Volver a la app", Perfil and Configuración. Below 1024px (icon rail) the same six links are a chip row at the top of the page. Not replicated: the admin variant has no "Publicar pedido" button (same as the source), but the mobile bottom bar stays the app one.
- Resumen: partly matched. Review banner ("N pedidos reportados esperan revisión", oldest report age, "Revisar") shown only when reports are open; stat tiles with the label above the number, the "Pedidos activos" tile as the large 2x2 tile from 1024px, single column on phones; "Actividad reciente" feed with the latest five audit events and a link to Auditoría. All eleven shipped metrics, the monthly chart and the monthly table stay. Not replicated: the delta lines under the numbers (+38 en 24 h, +12 % vs. abril: no such queries), the "Moderación" badge on feed rows, the date subtitle (the lead line is the shipped one).
- Usuarios: partly matched. Capsule search plus a Todos / Activo / Suspendido segmented control (links, no JS), avatar rows with a shield for admins, organization and email, role, status badge, last access and activity; Editar and Suspender/Reactivar stay on each row. Not replicated: the "Invitados" filter (no such account status), the slide-over detail panel (the pencil opens the shipped detail page).
- Organizaciones: partly matched. Kind chips filter the list server-side, avatar rows with organization, kind, city, member count and status; "Nueva organización" jumps to the create form, which stays in the side column. Not replicated: the member and published-demand counters, the activate switch and the slide-over panel (the detail page keeps the shipped team and edit forms).
- Invitaciones: partly matched. State tabs with counts (Todas, Pendiente, Aceptada, Vencida, Revocada) as links, rows with name and email, organization, role and expiry, status badge, Reenviar and Revocar. The create form stays inline in the side column (the source has a button). Not replicated: the "por <inviter>" line (the inviter is not in the list data).
- Moderación: partly matched. Lead line, open-report cards (reason badge, details, requirements, note, hide checkbox, resolve and dismiss), the demands list as rows with hide and restore. Not replicated: the master-detail layout with the report queue on the left, the "Resueltos" tab and the per-report "hace 6 h · Inmobiliaria" line. The demands table is now a list (`tbody tr` no longer exists).
- Auditoría: partly matched. Day groups (Hoy, Ayer, Esta semana, Antes, reusing `notifications.groups.*`) with a vertical timeline, a round icon per action family, "Actor · acción" with the raw action code, entity and metadata line, mono time. The action filter stays a select. Not replicated: the date-range select and "Exportar CSV" (no range parameter or export endpoint).
- Test changed: `mandatory-scenario.spec.ts` "the admin sees the audit trail" counts `.pj-audit-item` instead of `tbody tr` (the audit table became a timeline). It still verifies that the filtered contact events are listed.
- New keys in all 4 locales: `admin.backToApp`, `admin.badge`, `admin.review.*`, `admin.recent.*`, `admin.usersCount`, `admin.filterAllUsers`, `admin.filterAllInvitations`, `admin.invitations.leadShort`, `admin.moderation.lead`.
