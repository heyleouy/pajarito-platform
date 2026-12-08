# UI variant: MagicPath "Fluid Command"

## Source

- Tool: MagicPath, project https://www.magicpath.ai/files/479486195223629824, component `rapid-shore-4203` (concept prop `fluid` of the shared `Marketplace` component).
- Files used: `Marketplace.tsx` and `market.css` (only the `fluid` branches plus the shared base), `FluidCommand.tsx`, `App.tsx`, `REVISION.txt`, and the renders `explore`, `explore-light`, `explore-detail`, `filters-modal`, `proposal-modal` at 1440 and 390.
- Not the Magic Patterns or Stitch "Fluid Command".

## Screens

- Covered by the source: Explore (list, detail panel, filters modal, proposal modal, light theme, mobile).
- Adapted from its language: dashboard, my demands, demand detail, new and edit demand, proposals, connections, notifications, profile, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

| Role                                                           | Dark                               | Light                              |
| -------------------------------------------------------------- | ---------------------------------- | ---------------------------------- |
| `bg` (page base)                                               | `#0C131B`                          | `#E9F2F4`                          |
| `surface` (floating panels)                                    | `#111D2B`                          | `#F5F8F8`                          |
| `surface-raised` / `surface-sunken` (table, inspector, inputs) | `#182630`                          | `#FFFFFF`                          |
| `surface-accent` (selected row, current nav)                   | `#203936`                          | `#E2F1EC`                          |
| `border`                                                       | `#30424D`                          | `#CDDCDF`                          |
| `accent`                                                       | `#79C9B4`                          | `#226656`                          |
| `glass`, `shadow-float` (new)                                  | translucent `#20343F`, deep shadow | translucent `#F5F8F8`, soft shadow |

- Typography: Manrope headings at weight 670 and letter spacing -0.04em; Inter body. Base size is 14px (was 15px).
- Radii: 8px controls, 11px table, 15px masthead, 16px panels. Spacing stays on the 4px scale.
- Motion: unchanged (120/180/240ms). `prefers-reduced-transparency` swaps glass for solid surfaces.

## Components and layout

- Shell: a floating rounded masthead (brand tile, navigation, search trigger, publish, appearance, bell, account menu) replaces the sidebar. Below 768px it is a flat top bar plus a floating pill bottom navigation.
- Explore: one rounded browse panel (title, search, filters button, text tabs, sort, table, pagination) and a sticky inspector card on the right.
- Table: dense rows with columns place, budget, purpose and stage, published. Mobile rows collapse to place, budget and time.
- Dialogs, menus and the bottom navigation use the glass fill and blur.
- Pages without a source screen keep their markup and pick up cards, tabs, buttons and forms from the new tokens.

## Interaction

- Command palette on the masthead search: `⌘K` or `Ctrl K`. It searches demands (GET `/app/discover?q=`) or jumps to a section. Arrow keys move through the list. Without JS the trigger links to Discover.
- Inspector: at 1100px and up it is a non-modal dialog beside the table and the first result is selected on load. Esc closes it. From 768 to 1099px it is a modal drawer. Below 768px rows open the demand page.
- Filters open in a centered glass dialog at every width.

## Mapping

| Source element       | Implementation                                                |
| -------------------- | ------------------------------------------------------------- |
| `.mast` floating bar | `.pj-topbar` in `shell.css`, markup in `AppLayout.astro`      |
| `⌘K` global search   | `CommandPalette.astro`, `scripts/command.ts`                  |
| `.browse` panel      | `.pj-panel` / `.pj-explore__browse` in `app.css`              |
| `.columns` / `.row`  | `.pj-discover-cols`, `DemandCard variant="row"`               |
| `.inspector`         | `#demand-drawer` restyled in `app.css`, `scripts/discover.ts` |
| filters modal        | `#filters-sheet` (`.pj-dialog`)                               |
| bottom pill (mobile) | `.pj-bottom-nav`                                              |
| `.tabs` pill         | `.pj-tab` in `components.css`                                 |
| tokens               | `tokens.ts` (`glass`, `shadowFloat`, `layout.mast` added)     |

## What was not replicated

- The concept's density toggle button: the app has no equivalent state and the table is always compact.
- Inputs use `border-strong`, not the concept's hairline `line`, to keep the WCAG 1.4.11 3:1 contrast.
- "Móvil" viewport switch and demo data names: prototype tooling.
- The proposal modal: the app sends proposals from the demand page, which keeps its form and routes.
- The concept's three-item mobile bar (Explorar, Buscar, Historial): the app keeps its five sections.
- Breadcrumbs sit in the masthead only from 1700px; below that they sit above the page title, because the navigation uses the room.
- Concept data (REQ-1042, 126 records): the app shows real demo data.
