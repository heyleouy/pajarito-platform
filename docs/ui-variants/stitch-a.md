# UI variant: Stitch A, "Fluid Command"

Branch `ui/stitch-a` (platform and design system). Port 4402 in the showcase.

## Source

- Tool: Google Stitch, project <https://stitch.google.com/projects/9988106417459322694>.
- Files: `design-sources/stitch/concept-a-fluid-command-desktop.html`, `concept-a-fluid-command-mobile.html` (Tailwind CDN, palette in the inline `tailwind.config`).
- Renders: `design-sources/renders/stitch-a/` (`explore@1440`, `explore@390`, secondary `hybrid-sidebar@1440`, "Fluid Command + Pacific Sidebar").
- Covered by the source: Explore (demand list + inspector, command palette, mobile list + bottom sheet + floating dock).
- Adapted by us (source silent): dashboard, my demands, demand detail, new and edit demand, proposals, connections, notifications, profile, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

| Group         | Source                                                                                                                                                                                                    | Implementation                                                                                                                                |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Dark colors   | `dark-background #0C131B`, `surface-container-low #111D2B`, `surface-container #182630`, `-high #20343F`, `outline-variant #263B47`, `primary #79C9B4`, `primary-container #1B4640`, `on-primary #00382E` | `themes.dark` in `tokens.ts`: `bg`, `surface`, `surfaceRaised`, `surfaceSelected` (new role), `border`, `accent`, `surfaceAccent`, `onAccent` |
| Light colors  | Stitch defines a light set (`#F5F8F8` background, white panels, `primary #006858`, `outline-variant #C2D2D6`)                                                                                             | `themes.light`, same roles. `borderStrong` and the text roles are kept at WCAG AA                                                             |
| Status colors | `dark-warning #FDBA45`, `dark-error #FFB4AB`, `dark-info #84CFFF`; light `#7F5700`, `#BA1A1A`, `#00658E`                                                                                                  | `warning`, `danger`, `info` and their surfaces, muted instead of the saturated containers                                                     |
| Type          | Manrope (headlines, 600), Inter (body 13-15 px), JetBrains Mono for REQ ids and key hints                                                                                                                 | Manrope/Inter unchanged; headings go to weight 600; base text 15 to 14 px; mono uses the system stack (JetBrains Mono is not in the lockfile) |
| Radii         | 4 / 6 / 8 / 12 / 16 / 20                                                                                                                                                                                  | `--pj-radius-xs` (4) added; sm 8, md 12, lg 16 kept                                                                                           |
| Spacing       | gutter 4-40, page margin 20                                                                                                                                                                               | existing 4 px scale                                                                                                                           |
| Motion        | 100 / 180 / 120 ms, ease-out                                                                                                                                                                              | existing 120 / 180 / 240 ms tokens                                                                                                            |
| Surfaces      | frosted header, inspector and dock (`backdrop-blur-xl`, 80-90% alpha)                                                                                                                                     | `color-mix` + `backdrop-filter` in `shell.css` and `app.css`                                                                                  |

## Components and layout

- **Shell.** Sidebar removed. One sticky, translucent command header: brand, segmented mode switcher (Home, Explore, My demands, Proposals, Connections), a centered command trigger, then bell, appearance menu, Publish, and an avatar menu (profile, team, admin, sign out). Below 1100 px the switcher wraps to a second row. Below 768 px it becomes brand + actions with a search row, plus a floating pill dock (the five existing mobile items).
- **Explore.** Search field and Filters button, chip strip (scope, quick property types), a bordered list panel with a header (count, key hint, sort), dense rows, and a docked frosted inspector (7/5 grid at 1024 px and up). Tablet: right drawer. Phone: bottom sheet.
- **Rows.** `.pj-demand` is now one line: mono REQ id, title and meta, purpose pill, budget, relative time. Used by Explore and My demands.
- **Tabs, chips, buttons.** Tabs are a segmented pill group; chips are 28 px pills with a mint active state; controls are 40 px on desktop and 44 px on phones.
- **Dialogs.** Blurred backdrop; the filter dialog replaces the permanent filter pane.
- **Other screens.** They inherit the tokens and components: cards on `surface`, mono eyebrows, 600-weight headings, inputs on the sunken surface.

## Interaction

- Command palette (Ctrl/Cmd+K, or the header trigger): links to every existing route, filters as you type, lists demands on the current page, free text goes to `/app/discover?q=`. Without JS the trigger is a link to Explore.
- Docked inspector: first result selected on load, row click or Up/Down + Enter swaps it. Selecting a row writes `?selected=`.
- Up/Down moves between rows while focus is in the list.
- Density toggle (compact / comfortable), remembered in `localStorage`.

## Mapping

| Source element         | Implementation                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Command header         | `.pj-topbar`, `.pj-topbar__inner` (`shell.css`), `AppLayout.astro`                                                          |
| Module switcher        | `.pj-modes`, `.pj-modes__link`                                                                                              |
| ⌘K trigger and palette | `.pj-cmd-trigger`, `CommandPalette.astro`, `.pj-cmd*` (`app.css`), `scripts/palette.ts`                                     |
| Theme button           | existing `ThemeToggle.astro` (menu), unchanged                                                                              |
| Chips                  | `.pj-chip`, `.pj-chip__dot`, `.pj-explore__chips`                                                                           |
| Density control        | `.pj-seg`, `scripts/discover.ts`                                                                                            |
| List panel and header  | `.pj-listpanel*`                                                                                                            |
| Demand row             | `DemandCard.astro`, `.pj-demand*` (`components.css`)                                                                        |
| Inspector              | `#demand-drawer` docked via `.pj-demand-drawer` at 1024 px and up; `DemandSummary.astro`, `.pj-demand-hero__*`, `.pj-facts` |
| Floating dock          | `.pj-bottom-nav`                                                                                                            |
| Bottom sheet           | `.pj-drawer` / `.pj-sheet` below 768 px                                                                                     |

## What was not replicated

- **JetBrains Mono and Material Symbols.** Not in the lockfile. Mono falls back to the system stack; icons stay Lucide.
- **Zone and "En pozo" quick chips.** The concept filters by neighborhood-like zones and stage. We offer scope and four property-type chips; stage, purpose and neighborhood stay in the Filters dialog.
- **Save (bookmark) button in the inspector.** There is no save-demand feature and none was added.
- **Seeded "Broker verificado" line.** The app shows the publisher category and the confidentiality note instead.
- **⌘N shortcut.** Reserved by browsers; Publish is a palette item and a header button.
- **Header theme toggle button.** Kept the existing Dark / Light / System menu, since theme is stored per user.
- **Mobile search pill on Explore.** Explore has its own search field with filter preservation, so the pill is hidden there. Other pages show the pill.
- **Mobile dock items.** The dock keeps the app's Home, Explore, Publish, Proposals, Profile instead of Explore, Orders, Proposals, Connections.
