# UI variant: Magic Patterns "Fluid Command"

Branch `ui/magicpatterns-fluid-command` (platform and design system). The running app reads as the Fluid Command concept; routes, forms, POST endpoints, validation, permissions and i18n are unchanged.

## Source

- Tool: Magic Patterns, https://www.magicpatterns.com/os/3wQe8bn1Znfsn3Vifw9X73 (React + Tailwind, read-only export in `pajarito-master-workspace/design-sources/magicpatterns/raw/`).
- Prototype `4av3J2WdR6VYctxKjAjpH2` (tokens in `index.css`, navigation in `index.tsx`), shell in `shared/fluid/Shell.tsx`.
- Frames: Marketplace Desktop `snkkebc9cpMvmwKRGboYaB`, Marketplace Mobile `mkeg5Z8hABtsStS4LbwbCE`, Mis pedidos `gptvgryvpQBotH3ZyagocH`, Publicar pedido `6WzmbJTa3dGjRc9G1Ctiow`, Propuestas `hCNjzKPWvZCEuPURWk8RFL`, Conexiones `8cxvC7ZQGJAuoFdtRuiJRW`, Notificaciones `oXn8bg8JCWUqVD9eQrPniv`, Perfil `cC6syEDFPB9yfMUbaDdKU3`.
- Docs: "Código · Fluid Command", "Código · Shared", and the tool handoff (floating window, ⌘K navigation, filters as tokens).
- Renders: `design-sources/renders/magicpatterns-fluid-command/`.

## Screens

- Covered by the source: explore (desktop and mobile), my demands, new demand, proposals, connections, notifications, profile.
- Adapted from its language: dashboard, demand detail, edit demand, proposal detail, connection detail, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

Defined in `pajarito-design-system/src/tokens.ts`; `dist/tokens.css` is generated.

| Role                            | Dark                                          | Light                                                                                      |
| ------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `bg` (the "room")               | `#0C131B` Pacific Deep                        | `#E9F2F4` Sea Foam                                                                         |
| `surface` (the window)          | `#111D2B`                                     | `#FFFFFF`                                                                                  |
| `surfaceRaised`                 | `#182630`                                     | `#F5F8F8`                                                                                  |
| `surfaceSunken`                 | `#0C131B`                                     | `#EDF3F4`                                                                                  |
| `surfaceAccent` (selection)     | `#17313A`                                     | `#E2F2ED`                                                                                  |
| `border` (hairline)             | `#233443`                                     | `#DDE6E9`                                                                                  |
| `glass`, `glassHighlight` (new) | `rgba(24,38,48,.66)`, `rgba(233,242,244,.06)` | `rgba(255,255,255,.72)`, `rgba(255,255,255,.8)`                                            |
| `accent`                        | Pacific Mint `#79C9B4`                        | `#1F6B5C` (derived; the concept uses Midnight as light CTA, applied to `.pj-btn--primary`) |

- Typography: Manrope for display, Inter for UI (same as the concept); Noto Sans SC for zh. Scale unchanged (12 to 52 px); rows use 14 px titles and 12.5 px facts, nav 13 px.
- Spacing: existing 4 px scale.
- Radii: sm 8, md 12, lg 18 (the window), pill; rows and inputs 10.
- Shadows: window `0 0 0 1px border, 0 30px 80px -30px rgba(0,0,0,.5)`; glass `inset highlight, hairline ring, 0 18px 50px -12px`.
- Motion: existing 120/180/240 ms.

## Components and layout

- Shell: the sidebar is gone. A sticky top bar holds the wordmark, a centered glass capsule (Explorar, Mis pedidos, Propuestas, Conexiones), and on the right Publicar pedido, theme, notifications bell and an avatar menu. Content sits in one rounded opaque window (`.pj-main`) inside the dark room.
- Avatar menu (`details[data-menu]`, works without JS): Inicio, Cuenta, Equipo (org admins), Admin, Cerrar sesión. This replaces the sidebar links that the capsule does not carry.
- Mobile (< 768): slim top bar and a floating glass capsule at the bottom with the existing five items (Inicio, Explorar, Publicar, Propuestas, Perfil).
- Discover: no hero and no permanent filter pane. A filter bar sits under the capsule: the search field with the active filters as removable tokens ("Barrio Pocitos ×", "Hasta USD 400 k ×"), the result count, the scope control (Activos, Históricos, Todos), the sort select and a Filters button that opens the full filter form in the existing sheet. Each token is a link to the same URL without that parameter, so it works without JS.
- Demand rows: one line per demand at 768 px and up (marker, mono REQ id, bold neighborhood · type, bedrooms · purpose, stage, budget, age), grouped by day (Hoy, Ayer, Esta semana, Anteriores) when sorted by date. Below 768 px the row folds to two lines (neighborhood and budget, then type · bedrooms · purpose and age). The marker is a mint dot for demands published in the last 24 hours, else a type icon. The state column shows what matters for that row: your proposal status, a closed demand, your own demand (or its proposal count on My demands), else the stage. The whole row is the link, named by the full title; the confidential-client text and the proposal count stay in the row as screen-reader text.
- Detail on Discover: from 1280 px the demand drawer is non-modal and docked on the right, as a sticky column of the window, and the first result opens on load (unless closed this session). Below 1280 px it is the modal drawer. Both keep `#demand-drawer`, Esc to close and `selected=` in the URL.
- Other lists (My demands, Proposals, Connections, Notifications): the window has no page heading block; a 56 px toolbar holds the segmented tabs with counts (or the title and count) and the primary action, then hairline rows. Notifications are grouped by day.
- Account and settings: the window holds a full-height nav with icons and flat, hairline-separated sections.
- Cards and panels use raised fill without borders; buttons and inputs use 10 px radius; icon buttons are round.
- Menus and dialogs use the glass material (with `prefers-reduced-transparency` fallback).
- Detail: the existing drawer is kept (slides over the window, rounded edge).
- Empty states, toasts, forms: existing components, re-skinned by the tokens.

## Interaction patterns

- ⌘/Ctrl+K focuses the search field on Discover, or goes to Discover elsewhere. `/` focuses search outside fields (`src/scripts/shortcuts.ts`).
- Filters stay as the existing GET form (shareable URLs); filter tokens are plain links; everything works without JS.
- Docked detail (`src/scripts/discover.ts`): clicking a row loads the fragment into the pane; the first result opens on load at 1280 px and up; Esc closes the non-modal pane; closing it is remembered for the session (`sessionStorage`).

## Mapping

| Source element                  | Implementation                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------- |
| `.pj-dark` / `.pj-light` tokens | `themes.dark` / `themes.light` in `tokens.ts`                                           |
| `.material` glass               | `.pj-material` in `shell.css`; `--pj-glass*` tokens                                     |
| `FluidShell` header and capsule | `layouts/AppLayout.astro`, `.pj-topbar`, `.pj-sidebar` (capsule), `.pj-nav__link`       |
| Window `main`                   | `.pj-main` in `shell.css`                                                               |
| Mobile floating capsule         | `.pj-bottom-nav` in `shell.css`                                                         |
| Publicar pedido ⌘N              | `.pj-publish` (no ⌘N hint; see below)                                                   |
| Avatar "VP"                     | `.pj-avatar-btn` + `.pj-menu`                                                           |
| Demand rows (one line)          | `.pj-demand` grid in `components.css`; markup in `components/DemandCard.astro`          |
| Filter bar and tokens           | `.pj-fbar`, `.pj-tokens`, `.pj-token` (`app.css`, `components.css`); `discover.astro`   |
| Day group headings              | `.pj-group__title`; `dayGroup()` in `packages/domain/src/format.ts`; `common.dayGroups` |
| Detail pane                     | `#demand-drawer` docked at 1280 px (`app.css`, `scripts/discover.ts`)                   |
| Tabs and toolbars               | `.pj-seg`, `.pj-toolbar` (`components.css`, `app.css`)                                  |
| ⌘K                              | `scripts/shortcuts.ts`                                                                  |

## What was not replicated

- Detail pane facts and actions: the pane shows the existing demand summary and its one primary link ("Enviar propuesta", "Ver mi propuesta" or "Ver detalles"). The concept's "5 propuestas privadas recibidas" card, the copy and bookmark buttons and the lock note under the button have no counterpart (no data or no feature).
- Split list and detail pane on My demands, Proposals and Connections: the app keeps its detail pages (tested behavior); only the list rows and toolbars follow the concept.
- Sentence-style tokens typed into the search bar, and the bottom action bar ("Enviar propuesta P", "Vista previa", "Acciones ⌘K") with its key hints: tokens are rendered from the current query and removed with a click; typing still searches. The key hints and ⌘N need new localized copy and would clash with the browser.
- Mobile Explore bottom bar ("Buscar o ir a…" with the filter count and a round add button): the app keeps its global bottom capsule (tested hook `.pj-bottom-nav`), so the search field and Filters button sit at the top of the list instead.
- Row details the data does not carry: the concept's "Sin preferencia", stage-less rows and "2 nuevas" proposal counters. Budget shows the top of the range in compact form ("USD 300 k"; es-UY compact notation is "mil", not "k") with the full range in the row tooltip.
- Saved views, row-by-row keyboard navigation, the command palette behind ⌘K (it only focuses search): new localized text and shortcuts that need their own design.
- Infinite scroll ("Cargando 186 pedidos más"): the app paginates server-side. Day group counts are per page.
- Notifications tabs (Todas, Sin leer, Propuestas, Conexiones), per-item action buttons and a second text line; Connections search; Profile zone chips, specialties and photo upload: no such data or filters exist.
- Mock data and the placeholder bird mark: the real brand mark is kept.
- Fonts: same families as the concept (Inter, Manrope), self-hosted through `@fontsource`.
