# UI variant: Magic Patterns "Pacific Native"

Branch `ui/magicpatterns-pacific-native`. This variant re-skins the running app after the Magic Patterns concept "Pacific Native" (concept C of the three directions in that project). Routes, forms, POST endpoints, validation, permissions and i18n are unchanged.

## Source

| Item    | Value                                                                                                                                                                                                                 |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tool    | Magic Patterns (MagicOS project), https://www.magicpatterns.com/os/3wQe8bn1Znfsn3Vifw9X73                                                                                                                             |
| Local   | `pajarito-master-workspace/design-sources/magicpatterns/raw/` (React + Tailwind v4, read-only)                                                                                                                        |
| Tokens  | `b4VMBMA1itUu9NAN8xG2GR.prototype/index.css`                                                                                                                                                                          |
| Shell   | `shared/native/Shell.tsx` (`NativeShell`, `Group`, `GroupRow`, `Chips`, `NEmpty`, `NSkeleton`)                                                                                                                        |
| Frames  | Marketplace Desktop `eGrxdx7r…`, Marketplace Mobile `1G5ufoAd…`, Mis pedidos `wVEZc2QJ…`, Publicar pedido `w1uYfuNH…`, Propuestas `x3BkRgmg…`, Conexiones `w9q3itYH…`, Notificaciones `riWrRSuP…`, Perfil `eXFjhw3N…` |
| Docs    | "Código · Pacific Native" `umgZ2ywT…`, "Código · Shared" `sA1NsCPn…`, handoff `i8vT2XUC…` (grouped lists, sheets, wizard, connection as a modal moment)                                                               |
| Renders | `design-sources/renders/magicpatterns-pacific-native/` (explore @1280 and @390, explore-mobile @390, my-demands, demand-new, proposals, connections, notifications, profile @1280)                                    |

## Screens

Covered by the source (8): explore desktop and mobile, my demands, publish demand (wizard), proposals, connections, notifications, profile and preferences.

Adapted from its language (everything else): dashboard, demand detail, edit demand, proposal detail, connection detail, settings, team, admin, login, landing, invite, password reset, suspended and the error pages. These inherit the tokens, shell, groups, pills and sheets through the shared classes, so they need no per-page code.

## Tokens

Concept direction: "a room, opaque grouped lists on it, glass that floats above both."

Color, dark (default):

| Concept     | Role               | Value                             |
| ----------- | ------------------ | --------------------------------- |
| `--bg`      | `bg`               | `#0C131B`                         |
| `--group`   | `surface`          | `#142130`                         |
| `--raise`   | `surfaceRaised`    | `#20343F` (Deep Ocean)            |
| `--line`    | `border`           | `#243342` (hairline, solid)       |
| `--fg`      | `text`             | `#E9F2F4`                         |
| `--fg2/fg3` | `textMuted/Subtle` | `#A6BDC7` / `#8FA8B3` (see below) |
| `--accent`  | `accent`           | `#79C9B4`                         |
| accent-soft | `surfaceAccent`    | `#1D3A3C`                         |
| `--glass`   | `glass` (new)      | `rgba(32,52,63,.58)`              |
| glass-edge  | `glassEdge` (new)  | `rgba(233,242,244,.09)`           |

Color, light (the concept defines it): `bg #E9F2F4`, group `#FFFFFF`, raise `#F5F8F8`, accent text `#23705F`, CTA `#20343F` with white text. In the app `accent` is Deep Ocean in light, so primary buttons, the selected pill and the Publish button are navy; `accentText` and `focus` stay teal `#23705F`.

Deviations for the WCAG AA tests: `textSubtle` stays `#8FA8B3` dark and `#566E7B` light (the concept's `fg3` is lower contrast on the light room). `borderStrong` is kept for input outlines (3:1).

- Typography: Manrope for display (headings semibold, 24px desktop; 30px bold on phones), Inter for UI (15px body, 14 to 15px rows, 12 to 13px captions), tabular numerals for money. Both come from `@fontsource-variable`. Concept fonts are the same two families; no mapping needed.
- Spacing: the existing 4px scale. Groups pad 16px, rows 12px 16px, page gutters 32px (16px on phones).
- Radii: `sm 12` (buttons, inputs, nav items), `md 16` (grouped lists, cards), `lg 22` (floating sidebar, sheets), pill (chips, tabs, tab bar, round Publish).
- Shadows and material: `.pj-liquid` = glass fill, 30px blur with 170% saturation, a 0.5px bright rim and a soft drop. Only floating chrome uses it. `prefers-reduced-transparency` falls back to an opaque surface.
- Motion: existing 120/180/240ms with the same ease; reduced-motion still zeroes them.

## Components and layout

- Shell: floating liquid sidebar (inset 12px, 208px, radius 22) with a mint-soft active item and count pills. 768 to 1023px: a floating 68px rail. Under 768px: top bar plus a floating pill tab bar (62px, 4 tabs) and a separate round Publish button.
- Top bar: transparent with a blur, no border, breadcrumbs only.
- Lists: `.pj-group` (inset grouped list, hairline separators inset 16px) with `.pj-group-head` (name plus count). Used for Discover (grouped by neighborhood, in the order the server returns), My demands, and, through `.pj-card`, the other lists.
- Demand row (`.pj-demand`): budget left in Manrope, title and facts in the middle, status badge and `REQ · age` on the right, a chevron. Under 640px of group width it stacks (budget and status, description, age). Container queries, so it also stacks beside the filters pane.
- Cards: no border, opaque `surface`, radius 16. Tables: no header fill, same surface.
- Chips and tabs: pills. Selected = `text` fill with `bg` text, as in the concept's `Chips`.
- Forms: filled inputs (12px radius), pill radio choices, tile choices for property type.
- Dialogs: glass sheets and drawers. Drawer floats inset 12px with radius 22; phones get a bottom sheet.
- States: grouped surface, no dashed border.

## Interaction patterns

- Wizard for "Publicar pedido": the same form in 4 steps (type and bedrooms, location, budget, details and requirements). The fifth segment is the existing server review step. One POST. `scripts/wizard.ts` adds a progress bar, Back and Next, and starts on the step with the first server-side error. Without JS every section is visible and the single submit works.
- Sheets: filters sheet and demand drawer keep the native `<dialog>` behavior.
- Keyboard: Enter inside a wizard field advances; the last step submits.

## Mapping

| Source element                  | Implementation                                                  | File                                                          |
| ------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------- |
| `pj-dark` / `pj-light` tokens   | `themes.dark` / `themes.light`                                  | `pajarito-design-system/src/tokens.ts`                        |
| `.liquid`                       | `.pj-liquid`, sidebar, tab bar, toast, menu, dialog             | `components.css`, `shell.css`                                 |
| `NativeShell` aside             | `.pj-sidebar`                                                   | `shell.css`, `layouts/AppLayout.astro`                        |
| `NativeShell` mobile nav + plus | `.pj-bottom-nav__pill`, `.pj-bottom-nav__publish`               | `shell.css`, `layouts/AppLayout.astro`                        |
| `Group` / `GroupRow`            | `.pj-group`, `.pj-demand`                                       | `components.css`, `components/DemandCard.astro`               |
| Neighborhood group header       | `.pj-group-head` (count of shown results; no median, see below) | `pages/app/discover.astro`                                    |
| `Chips`                         | `.pj-tab`, `.pj-chip`                                           | `components.css`                                              |
| `NEmpty`                        | `.pj-state` (State.astro)                                       | `components.css`                                              |
| Wizard progress and steps       | `.pj-wizard-progress`, `.pj-form-section[data-step]`            | `components/DemandForm.astro`, `scripts/wizard.ts`, `app.css` |
| Type tiles                      | `.pj-segmented--tiles`                                          | `components.css`                                              |
| Detail panel (sheet)            | `.pj-drawer` in Discover                                        | `components.css`                                              |
| Stat cells in the sheet         | `.pj-facts`                                                     | `app.css`                                                     |

## What was not replicated

- Neighborhood medians and "38 new today": no such data exists in the app; group headers show the number of results on the page instead.
- Neighborhood chip bar with counts in Discover: the app's filter form already has neighborhood chips with counts, kept in the filters pane.
- Floating bottom filter bar with removable chips and a sort control: the app keeps its filters pane, scope tabs and active chips, because moving them would change the filter form flow.
- Bedrooms +/- stepper and budget slider in the wizard: the app's fields are radios and a numeric input; they stay native for no-JS and validation parity.
- Mobile bottom nav shows Home, Explore, Proposals, Profile (the app's routes) instead of the concept's Explore, Orders, Proposals, Connections; Publish is the round button.
- Connection as a full-screen modal moment: kept as the existing detail page with the match banner, restyled. Adding a modal would change the connect flow.
- Framer-motion step transitions: only CSS transitions, to avoid new dependencies.
- ⌘K palette: not in this concept; none added.
- Bird mark: the concept's placeholder `BirdMark` is not used; the app keeps the official isotype.
