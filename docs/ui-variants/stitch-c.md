# UI variant: Stitch concept C, "Pacific Native"

Branch `ui/stitch-c` (platform and design system). Every feature, route, form, endpoint, permission and locale key is unchanged. Only tokens, CSS, shell markup and one new progressive-enhancement script differ from `main`.

## Source

- Tool: Google Stitch, project <https://stitch.google.com/projects/9988106417459322694>.
- Files: `design-sources/stitch/concept-c-pacific-native-desktop.html` and `concept-c-pacific-native-mobile.html` (Tailwind CDN, palette in the inline `tailwind.config`). Renders: `design-sources/renders/stitch-c/explore@1440.png`, `explore@390.png`, and `hybrid-sidebar@1440.png` (secondary reference for the desktop sidebar).
- Screens covered by the source: Explore (desktop three-panel, mobile list). Screens adapted from its language: dashboard, my demands, demand detail, new/edit demand, proposals, connections, notifications, profile, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

| Area                          | Concept                                                   | Implementation (`pajarito-design-system/src/tokens.ts`)            |
| ----------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| Dark bg / panel / hover       | `#0C131B` / `#111D2B` / `#182630`                         | `bg`, `surface`, `surfaceRaised`                                   |
| Dark selected                 | `#1B4640` (primary-container)                             | `surfaceAccent`                                                    |
| Dark borders                  | `#263B47`, outline `#6E828C`                              | `border`, `borderStrong`                                           |
| Dark text                     | `#E9F2F4`, `#A6BDC7`                                      | `text`, `textMuted`                                                |
| Accent                        | `#79C9B4` (dark), `#006858` (light)                       | `accent`, `accentText`, `focus`                                    |
| Light bg / surface / selected | `#F5F8F8` / `#FFFFFF` / `#E9F2F4` family                  | `bg`, `surface`, `surfaceAccent` (`#DDEFEA`, derived for contrast) |
| Light borders                 | `#C2D2D6`, outline `#6E7A75`                              | `border`, `borderStrong`                                           |
| Radii                         | 8 / 12 / 16 / 20 / full                                   | `radius.sm/md/lg/xl/pill` (`xl` is new)                            |
| Type                          | Manrope headlines 600, Inter body; 12 to 15px dense scale | `font.brand`, `font.ui`; `text.xs 12`, `sm 13`, `base 14`          |
| Mono                          | JetBrains Mono, 11px, +0.2px tracking                     | system mono stack, 12px (see "Not replicated")                     |
| Motion                        | 100ms state, 180ms enter, 120ms exit                      | existing `motion.fast/base` (120/180ms)                            |

Warning, danger, success and info roles keep their existing values. The contrast tests (WCAG AA) pass for both themes.

## Components and layout

- Shell (`shell.css`): the page is a bg with 16px padding. The sidebar and the main area are separate floating panels (20px radius, 1px border). The sidebar is translucent with `backdrop-filter`, and the theme menu sits in its brand row (the top bar keeps it below 1024px). Below 1024px it collapses to a rail, below 768px to a top bar plus a floating bottom navigation as in the mobile render: a pill with four destinations (active item in a mint tint) and, beside it, the round accent Publish button. The mobile main area has no panel chrome; lists become one rounded group per day.
- Explore (`discover.astro`, `app.css`): at 1280px and up the outer main panel and top bar are dropped on this page, leaving three floating panels (sidebar, feed, detail). The feed panel holds a small page title ("Explorar" plus the subtitle), the search pill, scope pills (Activos, Históricos, Todos) with a Filtros pill, active-filter chips, the count and sort, and the day-grouped list, which scrolls inside the panel.
- Navigation: pill-ish rows (12px radius), selected row on the accent surface. The pill Spotlight trigger sits under the brand. The primary CTA is a full-pill mint button at the sidebar foot.
- Buttons, chips, tabs, search: pills. Scope tabs (Active/Historical/All) are a pill selection instead of an underline.
- Feed rows (`DemandCard.astro`, `.pj-demand*` in `components.css`): a compact three-line row used by Discover and My demands. Mono `REQ-nnnn · age` at the left with the budget at the right, the title, then a facts line (an eye-off icon with screen-reader text for the confidential client, bedrooms, purpose, stage) with proposal activity at the right. Non-active demands add a status badge on the first line. The selected row gets a mint outline on the accent surface. On mobile each day is a rounded group with dividers.
- Day groups: `dayBucket()` in `packages/domain/src/format.ts` buckets `published_at` by Montevideo calendar day into today, yesterday, this week (2 to 6 days) and earlier. Headers show only while the sort is "recent"; other sorts keep one list so a header never repeats. Keys `discover.groups.*` exist in all four locales.
- Filters: the permanent filter pane is gone. The Filtros pill opens the existing `#filters-sheet` dialog (the same form on every width) and its `#filters-sheet` link target still opens it without JS. Active filters stay as removable chips.
- Detail canvas: at 1280px and up with JS, the same `#demand-drawer` dialog is shown non-modally in a docked panel next to the feed (`.pj-explore[data-docked]`); the first row opens by default, and picking a row, Esc and the close button behave as before (`?selected=` is set and cleared). Below 1280px it is the modal floating drawer. The hero is a grid: mono ref and status, large title, and the budget (accent colour) at the right; facts sit in rounded tiles, the publisher block is a rounded callout, and a footer with the confidential tag and the primary action is pinned to the bottom.
- Forms, tables, notices, toasts, menus, dialogs: radius raised to 12 to 20px, pill buttons, quieter table headers (no uppercase).
- Auth and public pages: the form sits in a single glass panel on the dark bg.

## Interaction patterns

- Docked detail (`apps/web/src/scripts/discover.ts`): `matchMedia('(min-width: 1280px)')` toggles `data-docked` on the explore wrapper and shows the dialog with `show()` instead of `showModal()`. Esc is handled by a document listener because a non-modal dialog has no native Esc. A resize across 1280px re-presents the open dialog. Without JS the feed is full width and rows link to the demand page.
- Spotlight (`⌘K` or `Ctrl+K`, or the sidebar trigger): a dialog with a search field that submits to `/app/discover?q=` and the primary navigation links. Arrow keys move through the links, Esc closes. `apps/web/src/scripts/spotlight.ts`. Without JS the trigger is a link to Discover. No new text keys: it reuses `common.search`, `discover.searchLabel`, `discover.searchPlaceholder`, `common.close` and the nav labels.
- Everything else keeps the existing patterns (drawer detail, filters sheet, GET filters, confirm dialogs).

## Mapping

| Source element                           | Implementation                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------- |
| Floating sidebar (`rounded-xl`, blur)    | `.pj-sidebar` in `shell.css`                                                            |
| Spotlight search button + overlay        | `.pj-spotlight-trigger`, `.pj-spotlight` (`app.css`), `AppLayout.astro`, `spotlight.ts` |
| Nav row, active `primary-container`      | `.pj-nav__link[aria-current]`                                                           |
| "Publicar pedido" pill                   | `.pj-sidebar__cta` (`.pj-btn`, pill)                                                    |
| Feed panel and header                    | `.pj-main` panel, `.pj-page-head`, `.pj-scope-tabs`                                     |
| Filter chips (Todos, Casas...)           | `.pj-tab`, `.pj-chip`, `.pj-choice`                                                     |
| Feed row (mono ref, budget, zone, facts) | `.pj-demand*` in `components.css`, `DemandCard.astro`                                   |
| Day headers ("Hoy", "Ayer")              | `.pj-day__label`, `dayBucket()`, `discover.groups.*`                                    |
| Filter chips row                         | `.pj-scope-tabs`, `.pj-filters-trigger`, `.pj-chips` (`app.css`), `#filters-sheet`      |
| Detail canvas (docked panel)             | `.pj-explore[data-docked]`, `.pj-demand-drawer`, `.pj-demand-hero*`, `.pj-detail-foot`  |
| Privacy callout                          | `.pj-notice--privacy`                                                                   |
| Mobile list group with dividers          | `.pj-discover-results` under 768px (`app.css`)                                          |
| Mobile pill nav with FAB                 | `.pj-bottom-nav__pill` (four links) and `.pj-bottom-nav__publish` (round button)        |
| Theme toggle button                      | existing `ThemeToggle.astro` in the topbar                                              |

## What was not replicated

- Day headers are "Hoy", "Ayer", "Esta semana" and "Antes" (four keys), not one header per date, and they appear only under the "recent" sort. The demo data is older than a week, so most screenshots show "Esta semana" and "Antes".
- Row title: the source titles a row with the neighbourhood only; pajarito keeps the full "Apartamento en Parque Miramar" because the detail heading and tests use it. The source facts line shows type, bedrooms, purpose, stage; ours shows bedrooms, purpose, stage and an eye-off icon for the confidential client. The publisher category moved to the detail panel.
- Docked detail needs JS and a 1280px viewport. Below that, or without JS, Discover keeps the modal drawer or the full page. The source selects the first row; we do the same on load without touching the URL, so a reload shows the same default.
- Detail panel content is the app's existing summary (six fact tiles, requirements, publisher). The source has four facts, a "Guardar" button and a verified-broker callout; there is no save feature, so there is no "Guardar".
- Source filter chips (Todos, Apartamentos, Casas, Inversión) are quick type filters; ours are the scope pills (Activos, Históricos, Todos) plus the Filtros pill, since type filtering lives in the sheet.
- The hybrid-sidebar render's second filter bar (Zona, type chips) and its Compacta/Cómoda density switch.
- Sidebar section labels ("Descubrir", "Gestión") and per-item counts (118, 6, 3): no matching locale keys or data. Only the unread count on Notifications remains.
- Spotlight result list of demands: the palette searches through the existing Discover route instead of a client-side index.
- JetBrains Mono and Material Symbols: not in the lockfile. Mono falls back to the system mono stack, icons stay Lucide.
- Mobile bottom nav with 3 items: the app keeps four destinations in the pill (Inicio, Explorar, Propuestas, Perfil) plus the round Publish button.
- Mobile Discover keeps the Filtros pill, scope pills, count and sort row (the concept shows only a search field).
- The sidebar's theme toggle is a menu (dark, light, system), not the source's single sun button.
