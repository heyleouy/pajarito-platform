# Responsive design

Breakpoint tokens: `pajarito-design-system/src/tokens.ts` (`breakpoints`, `layout`). Shell rules: `pajarito-design-system/src/shell.css`. Page-level rules: `apps/web/src/styles/app.css`. CSS media queries use `max-width` steps at 1279, 1023 and 767 px.

## Target widths

From the brief: 320, 390, 430, 768, 1024, 1280, 1440, 1920 px. `apps/web/e2e/responsive.spec.ts` checks the navigation pattern and the absence of horizontal overflow at 320, 390, 768, 1024, 1280 and 1920 px on Home, Discover, Proposals, New demand and Profile. Screenshot coverage is documented in [VISUAL-QA.md](VISUAL-QA.md).

## Layout by range

| Range     | Shell                                    | Content padding                            | Discover                                                                                         | Detail pages (`.pj-two-col`) |
| --------- | ---------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------- |
| ≥ 1280    | Sidebar 248 px                           | 32 px                                      | Filters pane (264 px, sticky) + results; cards open the detail drawer. Content max width 1440 px | Two columns                  |
| 1024–1279 | Compact sidebar 216 px                   | 32 px                                      | Filters pane + results; cards open the detail drawer                                             | Two columns                  |
| 768–1023  | Rail 76 px, icon-only                    | 24 px                                      | Results only; **Filters** button opens the sheet dialog; cards open the detail drawer            | One column                   |
| < 768     | Top bar + bottom nav (64 px + safe area) | 16 px sides, bottom padding clears the nav | Results only; Filters button opens a bottom sheet                                                | One column                   |

Default content width is 1200 px (`layout.content`); Discover and admin pages use the wide variant (1440 px).

## Mobile specifics (< 768 px)

- Bottom navigation: five equal columns, labels truncate, Publish has an accent tile. Respects `env(safe-area-inset-bottom)`.
- Top bar respects `env(safe-area-inset-top)`. Viewport meta uses `viewport-fit=cover`.
- Breadcrumbs hidden; back button shown on detail and form pages.
- Forms: one column (`.pj-form-grid` collapses ≤ 640 px). Form actions stack full-width in reverse order, so the primary action is on top.
- Sticky primary actions (`.pj-sticky-actions`) on the demand form and review step sit above the bottom navigation.
- Filters: `<dialog class="pj-sheet">` anchored to the bottom, max height 88 dvh, rounded top corners, grab handle, slide-up animation (disabled with reduced motion).
- Detail views are full-screen pages (no master–detail).
- Tables in admin use `.pj-table--stack` and `.pj-table-wrap` to stack or scroll on narrow screens.
- Search button hidden; the search field submits on Enter (`enterkeyhint="search"`).
- "Publish" quick button on Home is hidden (the bottom bar has it).

## Tablet specifics (768–1023 px)

- Rail with 56 × 52 px targets; unread count as a small badge on the bell item.
- The sidebar "Publish a demand" button becomes an icon button.
- Filters move into the sheet dialog (centered dialog styling above 767 px).

## Desktop specifics (≥ 1280 px)

- Discover master–detail: clicking a card title loads `/app/demands/:id?fragment=1` into the detail drawer and updates `?selected=` with `history.replaceState`. Modifier-clicks and middle-clicks open the full page as normal.
- Persistent filters pane; selections submit as a GET form.

## Other breakpoints in `app.css`

| Width  | Rule                                                                                          |
| ------ | --------------------------------------------------------------------------------------------- |
| ≤ 1100 | Home dashboard columns stack                                                                  |
| ≤ 900  | Landing hero becomes one column, art hidden; account navigation becomes a horizontal scroller |
| ≤ 720  | Home counters become a 2 × 2 grid                                                             |
| ≤ 480  | Landing steps one column; definition lists stack                                              |

## Touch targets

`layout.touchTarget` is 44 px. Navigation links are 40 px tall in the sidebar, 52 px in the rail, and the full bottom-nav height on mobile.

## Text expansion

Labels truncate with ellipsis in navigation and list rows (`.pj-truncate`, `.pj-nav__label`). Chinese uses `line-break: strict` and the Noto Sans SC fallback. Layout checks per locale are part of the screenshot run (`pnpm test:screenshots`), not of the default E2E suite.
