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
