# UI variant: Stitch B, "Quiet Data"

Branch `ui/stitch-b` in both `pajarito-platform` and `pajarito-design-system`. Port 4403.

## Source

- Tool: Google Stitch, project https://stitch.google.com/projects/9988106417459322694 (concept B, "Quiet Data").
- Files: `design-sources/stitch/concept-b-quiet-data-desktop.html` and `concept-b-quiet-data-mobile.html` (Tailwind CDN, palette in the inline `tailwind.config`), renders `design-sources/renders/stitch-b/explore@1440.png` and `explore@390.png`.
- Screens covered by the source: Explore, desktop (rail, table, 400px inspector, command palette) and mobile (hairline list, full-screen push detail, sticky action bar).
- Screens adapted from its language: dashboard, my demands, demand detail, new and edit demand, proposals, connections, notifications, profile, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

Color roles (`src/tokens.ts`, generated into CSS variables). Stitch names in brackets.

| Role      | Dark      | Light     | Stitch                                  |
| --------- | --------- | --------- | --------------------------------------- |
| bg        | `#0C131B` | `#F5F8F8` | background                              |
| surface   | `#111D2B` | `#FFFFFF` | surface-container-low / -lowest         |
| raised    | `#182630` | `#EFF4F5` | surface-container / -low                |
| sunken    | `#080E14` | `#EAF1F3` | surface-container-lowest (rail, inputs) |
| accent bg | `#1B4640` | `#DDEFEA` | primary-container                       |
| border    | `#263B47` | `#C9D8DC` | outline-variant                         |
| strong    | `#6E828C` | `#66808C` | outline                                 |
| accent    | `#79C9B4` | `#006858` | primary                                 |
| warning   | `#FDBA45` | `#7F5700` | warning                                 |
| danger    | `#FFB4AB` | `#BA1A1A` | error                                   |
| info      | `#84CFFF` | `#00658E` | info                                    |

Light is Stitch's own light palette. The status surfaces (warning, danger, success, info) are derived for AA contrast. The design-system contrast tests pass.

- Type: Manrope 600 for headings (h1 24/30, page title in dense pages 20, h3 15/20), Inter for body (base 14/22, small 13/20, label 12). Mono for refs, counts, crumbs and eyebrow: the concept uses JetBrains Mono, mapped to `ui-monospace` (SF Mono, Menlo) because no `@fontsource` package for it is in the lockfile.
- Spacing: existing 4px scale; Stitch gutters (4, 8, 12, 16, 24, 32) are all on it. Page margin 24px desktop, 16px phone.
- Radii: 6 (controls), 8 (cards, table), 12 (dialogs), 4 (badges, segmented items). Previously 8, 12, 16.
- Shadows: none on surfaces; light shadows only on menus, toasts, dialogs.
- Motion: 100ms state changes, 180ms surface enter, ease `cubic-bezier(0.16, 1, 0.3, 1)` (Stitch `surface-enter`).
- Layout: rail 224px, topbar 56px (52px phones), bottom nav 60px, inspector 400px.

## Components and layout

- Shell: slim left rail (sunken background, hairline border), wordmark plus market tag, command trigger, nav with 32px rows and a neutral active tint, "Quick views" group, user and sign-out at the foot. Topbar: mono breadcrumb, "Publish a demand" button, theme menu, bell. 768 to 1023: icon rail. Phones: top bar "pajarito / Section" plus bottom nav.
- Explore: segmented scope control, search, sentence-free filter pane (flat, hairline divider), table-like list of hairline rows with a sticky column header, 400px inspector pane on the right.
- Lists and cards: cards are flat with a hairline border and 8px radius; demand rows have no card chrome.
- Forms: 36px controls on desktop (44px on phones), hairline borders, 6px radius, mint focus ring.
- Dialogs and sheets: native `<dialog>`, 12px radius, lighter shadow.
- Empty states: dashed hairline box, unchanged structure.

## Interaction patterns

- Command palette (`src/scripts/palette.ts`): ⌘K or Ctrl+K, or the rail trigger. It lists the rail's own links (pages, quick views, publish). Arrow keys, Enter, Esc. The trigger is `hidden` until the script runs.
- Quick views: three plain links into Discover with server-side filters (investment, under construction, all).
- Inspector (`src/scripts/discover.ts`): at 1280px and above a row opens the same server-rendered fragment in a non-modal fixed pane, anchored to the right edge, with the list shifted left. Esc closes it. Below 1280 it stays the modal drawer. `?selected=` is kept.
- ArrowUp and ArrowDown move focus between rows.

## Mapping

| Source element                       | Implementation                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Rail, active item, mono counts       | `shell.css` `.pj-sidebar`, `.pj-nav__link`, `.pj-count`; `AppLayout.astro`                       |
| "Ir a... ⌘K" trigger and palette     | `.pj-palette-trigger`, `.pj-palette` (`app.css`), `scripts/palette.ts`, keys `palette.*`         |
| "Vistas rápidas"                     | `.pj-nav-views` in `AppLayout.astro`, key `nav.quickViews`                                       |
| Toolbar title, count, publish button | `.pj-page-head--dense`, `.pj-btn--publish` in the topbar                                         |
| Data table, sticky header            | `.pj-demand-cols`, `.pj-demand` grid in `components.css` (container queries); `DemandCard.astro` |
| Selected row                         | `.pj-demand[aria-current]` tint and 2px accent bar                                               |
| Inspector drawer                     | `.pj-demand-drawer[open]` at 1280+ in `app.css`; `discover.ts`                                   |
| Active/closed segmented control      | `.pj-scope-tabs` in `app.css`                                                                    |
| Mobile hairline list                 | `.pj-demand` default (non-container) grid areas                                                  |
| Mobile bottom bar                    | `.pj-bottom-nav` (kept as navigation, restyled)                                                  |
| Color tokens                         | `tokens.ts` `themes`                                                                             |
| Radii, type, motion                  | `tokens.ts` `radius`, `text`, `motion`; `components.css`                                         |

## What was not replicated

- Per-item counts in the rail and quick views (118, 6, 14, 5, 2): the app has no cheap source for them and adding queries would change behavior. Only the unread notifications count remains.
- "Solo Inversión" and "En pozo" as in-page client filters: they are links that reload Discover with real filters.
- Mobile Explore bottom bar of "Filtros" and "Publicar": the bottom nav stays so navigation does not change. Filters sit beside the search field and publish is the nav's center item.
- Mobile full-screen push detail: phones keep the existing link to the full demand page.
- Table columns Type and Zone as separate columns: the row link text keeps "type in neighborhood", which tests and screen readers use. Rows show a location and publisher-category sub-line instead.
- Status badge on every row: only non-active statuses show.
- Theme toggle in the rail: stays in the topbar menu (Dark, Light, System) because the e2e tests rely on it.
- JetBrains Mono and Material Symbols: mapped to the system monospace and the existing Lucide icons.
- Live in-page text filter ("Filtrar tabla..."): the existing server-side search is used.
