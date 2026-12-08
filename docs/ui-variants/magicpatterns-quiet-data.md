# UI variant: Magic Patterns "Quiet Data"

Branch `ui/magicpatterns-quiet-data`. A restyle of the running app so it reads as the Magic Patterns concept "Quiet Data" (concept B of the three directions). Routes, forms, POST endpoints, validation, permissions and i18n are unchanged.

## Source

| Item      | Value                                                                                                                                                                                                                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tool      | Magic Patterns (MagicOS project)                                                                                                                                                                                                                                                                                              |
| Project   | https://www.magicpatterns.com/os/3wQe8bn1Znfsn3Vifw9X73                                                                                                                                                                                                                                                                       |
| Prototype | `tDFHT7GVBamKYAKVxdx9MQ.prototype` (tokens in `index.css`, screen switch in `index.tsx`)                                                                                                                                                                                                                                      |
| Frames    | Marketplace Desktop `9LscDs3qDyDCT1awwiujAd`, Marketplace Mobile `ochSCx9uuc2cNf5VLh87D5`, Mis pedidos `1GSJ2tYSVZQQ15aS3thNAV`, Publicar pedido `5hyMfPLfw8obfmHWAsgPCT`, Propuestas `c6oWZzxYu58Ly8d2vEn2T8`, Conexiones `ibTFDS7e3fQ73XbgLa5geK`, Notificaciones `ospy94LdWAkRg8LbXVcfqR`, Perfil `uF7onqV2R2RwepP3dtfvhV` |
| Docs      | `u2TvGygR4QLyUUzGpWfEMr.doc` (code of Quiet Data), `sA1NsCPnn7YmVhdEowygYw.doc` (shared code), `i8vT2XUCFhob61BoKMqLLn.doc` (handoff)                                                                                                                                                                                         |
| Renders   | `design-sources/renders/magicpatterns-quiet-data/` (explore @1280 and @390, explore-mobile @390, my-demands, demand-new, proposals, connections, notifications, profile @1280)                                                                                                                                                |

The concept is React + Tailwind v4 + framer-motion + lucide. None of that is used here: the language is translated to Astro, `pj-*` classes and design-system tokens. Only the Magic Patterns design is used; other tools' "Quiet Data" variants are not mixed in.

## Screen coverage

| Source frame      | App screen                      | Treatment                                           |
| ----------------- | ------------------------------- | --------------------------------------------------- |
| Marketplace (D/M) | `/app/discover`                 | Table rows, sentence filter, inspector, mobile list |
| Mis pedidos       | `/app/my-demands`               | Hairline tabs with counts, row list                 |
| Publicar pedido   | `/app/demands/new`, `[id]/edit` | Flat form sections, typographic headings            |
| Propuestas        | `/app/proposals`                | Row list, state in text, stepper as numbered line   |
| Conexiones        | `/app/connections`              | Row list, avatars as initials                       |
| Notificaciones    | `/app/notifications`            | Grouped-by-time rows, kind in muted text            |
| Perfil            | `/app/profile`                  | Settings left nav + hairline sections               |

Adapted (not in the source, same language): dashboard (`/app`), demand detail, proposal detail, connection detail, settings, team, admin (all pages), login, forgot/reset password, invite, suspended, landing, 404 and 500.

## Tokens

Defined in `pajarito-design-system/src/tokens.ts` (generates `dist/tokens.css`).

### Color

Colour is reserved for selection and state. Surfaces are opaque; structure comes from hairlines.

| Role (CSS var)          | Dark                      | Light                        | Source token               |
| ----------------------- | ------------------------- | ---------------------------- | -------------------------- |
| `bg`, `surface`         | `#111D2B`                 | `#FFFFFF`                    | `--bg`, `--panel`          |
| `side`, `surfaceSunken` | `#0C131B`                 | `#F5F8F8`                    | `--side`                   |
| `surfaceRaised`         | `#182630`                 | `#F5F8F8`                    | `--raise`                  |
| `surfaceAccent`         | `#192B36` (mint 8% on bg) | `#EAF5F2` (teal 7% on white) | `--sel`                    |
| `border`                | `rgba(166,189,199,.09)`   | `rgba(17,29,43,.07)`         | `--line`                   |
| `borderMid`             | `rgba(166,189,199,.16)`   | `rgba(17,29,43,.13)`         | `--line2`                  |
| `borderStrong`          | `#5F7988`                 | `#728995`                    | input outline, kept at 3:1 |
| `hover`                 | `rgba(166,189,199,.05)`   | `rgba(17,29,43,.03)`         | `--hover`                  |
| `text`                  | `#E9F2F4`                 | `#111D2B`                    | `--fg`                     |
| `textMuted`             | `#A6BDC7`                 | `#3E5664`                    | `--fg2`                    |
| `textSubtle`            | `#7F97A2`                 | `#5F7581`                    | `--fg3`                    |
| `accent`, `brandMark`   | `#79C9B4`                 | `#1F6B5C` / mark `#329783`   | `--accent`                 |
| `accentText`            | `#79C9B4`                 | `#1C6455`                    | `--accent-text`            |
| `cta`, `onCta`          | `#E9F2F4` on `#111D2B`    | `#111D2B` on `#FFFFFF`       | `--cta`, `--on-cta`        |
| `warning`               | `#E7B86A`                 | `#7E5200`                    | `--warn`                   |

New roles `side`, `borderMid`, `hover`, `cta`, `onCta` were added. Contrast pairs for them are in `contrastPairs` and run in `tokens.test.ts` (WCAG AA).

### Typography

| Token    | Value                                                                                                                                    |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Families | Inter Variable (UI), Manrope Variable (display, headings, numbers), Noto Sans SC (zh)                                                    |
| Scale    | xs 12/16, sm 13/20, base 13/20, lg 15/22, xl 18/26, 2xl 22/28, 3xl 28/34, 4xl 34/40, 5xl 48/52. Inputs stay 16px on mobile (no iOS zoom) |
| Weights  | 400 body, 500 labels and nav, 600 numbers and headings                                                                                   |
| Numerals | Tabular figures on every figure column (`.pj-num`, `.pj-money`)                                                                          |
| Eyebrows | Sentence case, muted. The uppercase tracked eyebrow is removed                                                                           |

### Spacing, radii, shadow, motion

| Token   | Value                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spacing | 4px scale unchanged. Rows 34px (compact) or 46px (comfortable). Sidebar 232px, inspector 400px                                                                    |
| Radii   | sm 6, md 8, lg 12, pill. Boxes are mostly square-cornered; pills only for switches and dots                                                                       |
| Shadow  | One floating layer ("overlay"): `0 0 0 1px borderMid, 0 24px 60px -16px rgba(5,10,15,.4)`, 94% opaque with 12px blur, opaque under `prefers-reduced-transparency` |
| Motion  | 100 / 150 / 200 ms, `cubic-bezier(.23, 1, .32, 1)`; zeroed under `prefers-reduced-motion`                                                                         |

## Components and layout

| Area         | Quiet Data                                                                                                                                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shell        | 232px sidebar on `side`: brand, search button with `⌘ K`, nav with counts as text, "Views" group, publish CTA, user row. Topbar is a 48px hairline bar with breadcrumbs. Rail <1024, bottom nav <768 |
| Lists        | Typographic table: muted 12px header, no zebra, hairline row rule, hover wash, selected row = tint + 2px accent bar. Closed rows muted                                                               |
| Cards        | No boxes. Sections are separated by a hairline; `pj-card` is transparent with a top rule                                                                                                             |
| Detail       | Inspector panel (drawer) with key/value rows and a hairline-split body, primary action pinned at the foot                                                                                            |
| Forms        | Transparent inputs, 1px outline, 32px tall on desktop (44px on touch), sentence-style headings                                                                                                       |
| Buttons      | Primary = inverted neutral (`cta`), secondary = outlined, ghost = text with hover wash                                                                                                               |
| Status       | Text plus a dot. No filled pills. "New" is accent text                                                                                                                                               |
| Dialogs      | Overlay layer: near-opaque, hairline ring, long soft shadow, light scrim                                                                                                                             |
| Empty states | Dotted hairline box, left-aligned text                                                                                                                                                               |

## Interaction patterns

| Pattern                 | Implementation                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `⌘K` / `Ctrl K` palette | `components/CommandPalette.astro` + `scripts/palette.ts`. Native `<dialog>` that links to existing routes and filters; free text goes to `/app/discover?q=`. Without JS the sidebar search is a link to Discover |
| Sentence filter         | `/app/discover`: the active filters are rendered as a readable sentence. Each fragment is a link that removes that filter (existing chip URLs)                                                                   |
| Saved views             | Sidebar "Views" group maps to existing URLs: active, historical and all scopes, and My requests. "Save view" is not built (needs storage)                                                                        |
| Keyboard rows           | `scripts/discover.ts`: `J`/`K` or arrows move focus between rows, `Enter` opens the inspector, `Esc` closes it                                                                                                   |
| Density                 | Compact / comfortable toggle on Discover, stored in `localStorage`, enhancement only                                                                                                                             |
| Inspector               | Existing demand drawer (`?selected=`), restyled as a side panel                                                                                                                                                  |

## Mapping

| Source element                         | pajarito implementation                                                 | File                                      |
| -------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------- |
| `.pj-dark` / `.pj-light` tokens        | `themes.dark` / `themes.light`                                          | design-system `src/tokens.ts`             |
| Sidebar (232px, `bg-side`)             | `.pj-sidebar`, `.pj-nav__link`, `.pj-sidebar__search`, `.pj-nav__views` | `shell.css`, `AppLayout.astro`            |
| Nav counts (`tnum`, muted)             | `.pj-nav__link .pj-count` restyled as text                              | `shell.css`                               |
| Search button `⌘K`                     | `[data-open-palette]` + `<kbd class="pj-kbd">`                          | `AppLayout.astro`, `CommandPalette.astro` |
| Publicar pedido button (`bg-cta`)      | `.pj-btn--primary` (now inverted neutral)                               | `components.css`                          |
| Breadcrumb header                      | `.pj-topbar`, `.pj-breadcrumbs`                                         | `shell.css`                               |
| Sentence filter (`F` dotted words)     | `.pj-sentence`, `.pj-sentence a`                                        | `discover.astro`, `app.css`               |
| Table with sticky header               | `.pj-demand-head` + `.pj-demand` grid rows                              | `DemandCard.astro`, `app.css`             |
| Budget bar, stage glyph                | `.pj-demand__bar`, `.pj-stage` (three ticks)                            | `DemandCard.astro`, `app.css`             |
| Inspector                              | `.pj-demand-drawer`                                                     | `components.css`, `app.css`               |
| Density segmented control              | `.pj-density`                                                           | `discover.astro`, `discover.ts`           |
| Tabs with counts                       | `.pj-tabs`, `.pj-tab`                                                   | `components.css`                          |
| Notification group labels, kind column | `.pj-notification`                                                      | `app.css`                                 |
| Profile sections with key/value rows   | `.pj-settings-grid`, `.pj-form-section`, `.pj-dl`                       | `app.css`                                 |
| Overlay layer                          | `.pj-dialog`, `.pj-menu__panel`, `.pj-palette`                          | `components.css`, `app.css`               |

## What was not replicated

- **Saved views with a "Save view" action.** Needs per-user storage. The sidebar views are fixed links to existing filter URLs; the source itself marks the action "Coming soon".
- **Multi-select rows, "Columns" picker and column resizing.** No backend or bulk actions exist for them.
- **Infinite scroll ("the rest loads as you scroll").** Discover keeps server pagination (`?page=`).
- **Inline sentence editing.** The source's words open popovers to edit a filter. Here the sentence reads filters back and removes them; editing stays in the filter pane and sheet, which work without JS.
- **Budget bar scale and per-row stage glyph from fixed bounds.** The bar uses the page's own min and max budget, not the source's USD 80k to 1.2M.
- **Source web font loading from Google Fonts.** Inter and Manrope come from the already-installed `@fontsource-variable` packages.
- **Soft input outlines.** The source uses a 16% hairline for inputs. Here inputs keep the 3:1 `borderStrong` outline to meet WCAG 1.4.11.
- **framer-motion transitions.** Replaced by CSS transitions with the same duration and curve.
- **The source's mock data and wording** (REQ-1015 to 1042, Altamar Propiedades, "Mis zonas"). The app shows real data and its own keys.
- **Mobile Explore header with a sheet-style filter icon pair.** Discover keeps its existing filters sheet trigger.
- **Publisher category column on Discover rows.** The source has no such column. Rows omit it; the inspector and detail page keep it.
- **Mobile Discover keeps the page title and sort above the list** (the source has a compact title only).
