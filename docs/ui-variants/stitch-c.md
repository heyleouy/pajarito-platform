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

- Shell (`shell.css`): the page is a bg with 16px padding. The sidebar and the main area are separate floating panels (20px radius, 1px border). The sidebar is translucent with `backdrop-filter`. Below 1024px it collapses to a rail, below 768px to a top bar plus a floating pill bottom navigation (active item in a mint tint, Publish as a round accent button), as in the mobile render. The mobile main area has no panel chrome; lists become one rounded group.
- Navigation: pill-ish rows (12px radius), selected row on the accent surface. The pill Spotlight trigger sits under the brand. The primary CTA is a full-pill mint button at the sidebar foot.
- Buttons, chips, tabs, search: pills. Scope tabs (Active/Historical/All) are a pill selection instead of an underline.
- Feed (Discover): demand cards become flat rows inside the main panel. They show a mono `REQ-nnnn · time` line, headline title, bold budget at the right, facts line and the confidential-publisher footer. The selected row gets a mint outline on the accent surface. On mobile the rows form one rounded group with dividers.
- Detail canvas: the demand drawer is a floating glass panel (inset from the viewport edge, 20px radius) holding the same fragment. Budget is set in the accent color, facts sit in a quiet bordered grid, the privacy notice is a rounded panel.
- Forms, tables, notices, toasts, menus, dialogs: radius raised to 12 to 20px, pill buttons, quieter table headers (no uppercase).
- Auth and public pages: the form sits in a single glass panel on the dark bg.

## Interaction patterns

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
| Feed row (mono ref, budget, zone, facts) | `.pj-demand*` in `components.css`, `DemandCard.astro` unchanged                         |
| Detail canvas                            | `.pj-drawer` panel, `.pj-demand-hero__budget`, `.pj-facts`                              |
| Privacy callout                          | `.pj-notice--privacy`                                                                   |
| Mobile list group with dividers          | `.pj-discover-results` under 768px (`app.css`)                                          |
| Mobile pill nav with FAB                 | `.pj-bottom-nav`, `.pj-bottom-nav__publish`                                             |
| Theme toggle button                      | existing `ThemeToggle.astro` in the topbar                                              |

## What was not replicated

- Temporal grouping ("Hoy", "Ayer") in the feed: needs grouping logic and new locale keys. Cards keep their relative date.
- Inline three-column detail (feed and detail side by side): Discover keeps its drawer and URL-driven selection, restyled as a floating panel.
- Sidebar section labels ("Descubrir", "Gestión") and per-item counts (118, 6, 3): no matching locale keys or data. Only the unread count on Notifications remains.
- Spotlight result list of demands: the palette searches through the existing Discover route instead of a client-side index.
- JetBrains Mono and Material Symbols: not in the lockfile. Mono falls back to the system mono stack, icons stay Lucide.
- Mobile bottom nav with 3 items: the app keeps its five destinations.
- Mobile Discover "Filtros" button and search stay as in the app (the concept shows only a search field).
