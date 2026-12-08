# UI variant: MagicPath "Quiet Data"

Branch `ui/magicpath-quiet-data`. One of the pajarito UI concepts compared in the showcase. Every feature, route, form and permission is unchanged; only tokens, shell, list and dialog styling moved.

## Source

- Tool: MagicPath, project https://www.magicpath.ai/files/479486195223629824, component `richly-sand-2842` ("Quiet Data").
- Files used: `src/components/generated/Marketplace.tsx` and `market.css` (only the `concept="quiet"` branch plus the shared base), `QuietData.tsx`, `REVISION.txt`, `component-context.json`, and the renders `explore@1440`, `explore@390`, `explore-light`, `explore-detail`, `filters-modal`, `proposal-modal`.
- This is not the Magic Patterns or Stitch "Quiet Data".

## Coverage

- Designed by the source: the Explore screen (list table, inspector panel, filters modal, proposal modal, global search palette, light theme, mobile list with bottom bar).
- Adapted by us (source language applied): dashboard, my demands, demand detail, new/edit demand, proposals, connections, notifications, profile, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

| Area                              | Source                                                    | pajarito token                                               |
| --------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------ |
| Dark bg / surface / raised / base | `#111d2b` / `#182630` / `#20343f` / `#0c131b`             | `bg`, `surface`, `surfaceRaised`, `surfaceSunken`            |
| Dark line / selection             | `#30424d` / `#203936`                                     | `border`, `surfaceAccent`                                    |
| Dark accent / on-accent           | `#79c9b4` / `#112b27`                                     | `accent`, `onAccent`                                         |
| Light bg / surface / base         | `#f5f8f8` / `#fff` / `#e9f2f4`                            | `bg`, `surface`, `surfaceSunken`                             |
| Light line / selection / accent   | `#cddcdf` / `#e2f1ec` / `#226656`                         | `border`, `surfaceAccent`, `accent`, `focus`                 |
| Dim text                          | `#a6bdc7` / `#465e68`                                     | `textMuted`                                                  |
| Type                              | Manrope headings (tight, -0.045em, ~670), Inter 14px body | `font.brand`, `font.ui`; `text.base` 14/22, `text.3xl` 34/40 |
| Radii                             | 7-8 controls, 11 table, 16 dialogs                        | `radius.sm` 8, `md` 11, `lg` 16                              |
| Layout                            | 68px mast, 172px rail                                     | `layout.mast`, `layout.sidebar`                              |
| Shadow / motion                   | `0 24px 65px` dialogs, glass blur 16-20px                 | `.pj-dialog`, `.pj-topbar`                                   |

Light is the source's own palette; dark is the default. Contrast tests pass for both.

## Components and layout

- Shell: full-width glass mast (brand, breadcrumb, search trigger, theme, bell) over a slim darker sidebar. `.pj-main` is `display: contents` so the topbar spans the grid.
- Navigation: rail items with tinted selection and accent text. Mobile: flat full-width glass bottom bar.
- Lists: Discover results are a bordered table (`.pj-demand-table`, `.pj-demand--row`) with header, selected-row inset accent bar; columns collapse below 1150px and become two-line rows on mobile.
- Tabs: pills with selection tint. Buttons 40px, primary 43px, 8px radius. Inputs on `surface`.
- Detail: the existing right drawer is the inspector (420px, solid surface). Dialogs and sheets: glass, 16px radius, 20px head.
- Filters: sheet at every width (source has no side filter pane).

## Interaction

- Ctrl/Cmd+K opens a quick-search palette (`scripts/palette.ts`): GET search form to Discover plus filterable links to existing routes, arrow-key navigation. The trigger is a plain link to Discover without JS.
- Existing: drawer selection with `?selected=`, filter sheet, autosubmit sort.

## Mapping

| Source element          | Implementation                                               |
| ----------------------- | ------------------------------------------------------------ |
| Mast, brand, breadcrumb | `AppLayout.astro`, `shell.css` `.pj-topbar`                  |
| Global search + kbd     | `.pj-cmd`, `#palette` in `AppLayout.astro`, `app.css`        |
| Rail                    | `.pj-sidebar`, `.pj-nav__link` (`shell.css`)                 |
| Bottom bar              | `.pj-bottom-nav` (`shell.css`)                               |
| Table header and rows   | `DemandCard.astro` `row`, `discover.astro`, `components.css` |
| Tabs, sort, count       | `.pj-tab`, `.pj-results-head`                                |
| Inspector               | `.pj-drawer` / `.pj-demand-drawer`                           |
| Filters modal           | `#filters-sheet` `.pj-dialog`                                |

## What was not replicated

- Persistent inspector column: the app keeps its modal drawer (needs a focus-trapping dialog; the demand page remains the full view).
- Density toggle and "Móvil" viewport switch: prototype controls, no app equivalent.
- Filters modal "Ver N pedidos" live count and select-only fields: the app keeps its chip/range filter form.
- Proposal modal: the app's propose flow is a full page, unchanged.
- Sidebar "Datos de demostración" note: not needed in the app.
- Mobile rows hide purpose/stage, publisher line, ref and status badge, as the source does; the demand page shows them.
- Input borders keep `borderStrong` (not the source's faint line) for WCAG 1.4.11.
- Bottom bar has 5 items (source 3) to keep every mobile destination.
