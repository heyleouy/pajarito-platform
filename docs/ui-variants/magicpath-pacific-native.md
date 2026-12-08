# UI variant: MagicPath "Pacific Native"

Branch `ui/magicpath-pacific-native` (platform and design system). Live on port 4410 in the showcase.

## Source

- Tool: MagicPath, project <https://www.magicpath.ai/files/479486195223629824>, component `young-sand-1180`.
- Files used (read-only, `pajarito-master-workspace/design-sources/magicpath/pacific-native/`): `src/components/generated/Marketplace.tsx` and `market.css` (only the branches of `concept="native"` plus the shared base), `PacificNative.tsx`, `App.tsx`, `REVISION.txt`, `component-context.json`.
- Renders compared: `design-sources/renders/magicpath-pacific-native/` (explore at 1440, 390 and the tool preview; explore-light, explore-detail, filters-modal, proposal-modal).
- This is not the Magic Patterns or Stitch "Pacific Native". Nothing was taken from those.

## Screens

Covered by the source: Explore only (a card grid with a floating bottom bar), with its states: light theme, demand detail, filters modal, proposal modal, global search.

Adapted from its language (no source design): landing, login, forgot and reset password, invite, dashboard, my demands, new and edit demand, demand detail page, proposals, connections, notifications, profile, settings, team, admin, error pages.

## Tokens

Color (dark / light), from `market.css`:

| Role                            | Dark                    | Light            | Token                           |
| ------------------------------- | ----------------------- | ---------------- | ------------------------------- |
| Page (`--base`)                 | `#0C131B`               | `#E9F2F4`        | `bg`                            |
| Cards, controls (`--surface`)   | `#182630`               | `#FFFFFF`        | `surface`                       |
| Hover, headers (`--raised`)     | `#20343F`               | `#F1F6F7`        | `surfaceRaised`                 |
| Inputs                          | `#111D2B`               | `#F5F8F8`        | `surfaceSunken`                 |
| Selected (`--select`)           | `#203936`               | `#E2F1EC`        | `surfaceAccent`                 |
| Lines (`--line`)                | `#30424D`               | `#CDDCDF`        | `border`                        |
| Accent                          | `#79C9B4`               | `#226656`        | `accent`, `accentText`, `focus` |
| Text on accent                  | `#112B27`               | `#FFFFFF`        | `onAccent`                      |
| Glass (masthead, dock, dialogs) | `#20343F` at 92%        | `#F5F8F8` at 94% | new role `glass`                |
| Float shadow                    | `0 24px 65px` black 33% | same, teal 16%   | new role `shadowFloat`          |

Strong borders (`borderStrong`) stay as before: the concept's lines are about 1.5:1, which fails WCAG 1.4.11 for input borders, so inputs keep the 3:1 border.

- Type: Manrope for headings and brand (h1 and wordmark tracking -0.045em), Inter for UI. The source uses the same two families. Scale unchanged (design-system `text`).
- Radius: controls 8, cards 14 (`radius.md`, was 12), dialogs 18 (`radius.lg`, was 16), nav pill 17.
- Spacing: 4px scale. Content column 1180px plus 25px side padding; masthead 68px (59px on phones).
- Motion: unchanged (120/180/240ms).

## Components and layout

- Shell: glass masthead (brand, breadcrumb, global search trigger with `⌘ K`, appearance menu, notifications, account menu) and a floating pill at the bottom. No sidebar at any width.
- Navigation: `.pj-dock` (every destination, 768px and up) and `.pj-bottom-nav` (the five primary ones, below 768px), both floating pills.
- Cards: grid of `.pj-demand` (3 columns, 2 below 1024px). Title and time on top, large budget with an arrow, purpose and stage, quiet footer. On phones, compact rows (place left, budget and time right).
- Tabs: pill segments (selected = accent text on `surfaceAccent`).
- Detail: preview opens as a centered modal (`.pj-modal`, 640px) on 768px and up; facts are label/value rows. Phones go to the full page, as before.
- Dialogs: glass panel, 16-18px radius, bottom sheet on phones.
- Forms, tables, notices, empty states: same components, new radii and colors.

## Interaction patterns

- Global search palette (`⌘K` / `Ctrl+K`, or the masthead trigger): a native dialog with a GET search form to Discover and links to every destination, filtered as you type; arrows move between links. Without JS the trigger is a link to Discover. Script: `apps/web/src/scripts/command.ts`.
- Filters dialog for all widths (replaces the left filter pane); filters, scope tabs, sort and pagination remain plain GET links and forms.
- Appearance menu, locale, CSRF, flash cookie and every POST endpoint are unchanged.

## Mapping

| Source element                           | Implementation                                                                                       |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `.market` palette                        | `themes` in `pajarito-design-system/src/tokens.ts`                                                   |
| `.mast`                                  | `.pj-topbar` in `shell.css`, markup in `layouts/AppLayout.astro`                                     |
| `.command-trigger`, `.overlay` (command) | `.pj-cmd-trigger`, `#command-palette`, `scripts/command.ts`, `.pj-palette__list` in `app.css`        |
| `.bottom`                                | `.pj-dock` and `.pj-bottom-nav` in `shell.css`                                                       |
| `.heading`, `.searchbar`, `.toolbar`     | `.pj-page-head`, `.pj-discover-bar`, `.pj-toolbar` (`pages/app/discover.astro`, `app.css`)           |
| `.tabs`                                  | `.pj-tabs` / `.pj-tab` in `components.css`                                                           |
| `.native .row` card                      | `.pj-demand` in `components.css`, `components/DemandCard.astro`, `.pj-discover-results` in `app.css` |
| `.inspector` (detail)                    | `.pj-modal` plus `DemandSummary`; `.pj-facts` rows in `app.css`                                      |
| `.pagination`                            | `.pj-pagination` in `app.css`                                                                        |
| Filters dialog                           | `#filters-sheet` (`.pj-dialog .pj-sheet`)                                                            |
| Proposal modal                           | The existing proposal form on the demand page, restyled                                              |

## What was not replicated

- Card/list density toggle: a client-side view switch with no counterpart in the server-rendered list. Phones get the compact rows instead.
- Per-page selector and "1-12 of N" counter: the app pages with fixed `PAGE_SIZE` links (page x of y kept).
- Search-as-you-type and instant filtering in the grid: results are server-side; the palette filters destinations only.
- "Móvil/Desktop" preview toggle and the transparency switch: demo controls of the prototype. `prefers-reduced-transparency` is honored instead.
- Proposal modal inside Explore: proposals are sent from the demand page (existing route and validation).
- Detail as a bottom sheet on phones: phones open the full demand page, as before.
- Input borders at 1.5:1 contrast: kept at 3:1 for WCAG.
- Demo-data label under the title: no such concept in the app.
