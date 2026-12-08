# Visual QA

## Matrix

`pnpm test:screenshots` captures **416** full-page screenshots: 4 locales (es-UY, en-US, pt-BR, zh-CN) × 2 themes × key pages (landing, login, invite, dashboard, discover, demand detail, new demand, my demands, proposals list, proposal pending/matched, connection, notifications, profile, settings, admin pages, 404) at 320/390/768/1024/1280/1440/1920 px for the main screens and 390/1440 for the rest. Output: `apps/web/visual-qa/<locale>/<theme>/<page>@<width>.png` (git-ignored). A 74-image subset is in [screenshots/](screenshots/).

## Review performed

Screens inspected by eye (not exhaustive): discover @320/1440 (es-UY light/dark, zh-CN dark), dashboard @390 light, proposal matched @1440 dark, new demand @390 zh-CN light, connection @390 en-US dark, landing @1440 pt-BR light, and the design-system showcase in both themes.

## Defects found and fixed

| #    | Defect                                                                                                    | Fix                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| V-01 | Discover @1440: filter + results + preview pane squeezed cards; budget inputs overflowed the filter panel | Preview pane only from 1440 with equal columns; filter column 248 px; `min-width: 0` on filter inputs |
| V-02 | Filter panel duplicated the Active/Historical/All tabs                                                    | Removed the scope fieldset; scope kept as hidden input                                                |
| V-03 | Card footer ("Cliente confidencial · …" vs proposal count) collided on narrow cards                       | Footer wraps                                                                                          |
| V-04 | Dashboard @390: pending-action rows truncated the ref and badge                                           | Rows wrap under 480 px                                                                                |
| V-05 | `hidden` attribute defeated by component `display` rules (e.g. draft-restore notice)                      | Global `[hidden] { display: none !important }` in the design system                                   |
| V-06 | Connection: organization icon on its own line                                                             | Rendered as an inline tag                                                                             |
| V-07 | Showcase: bottom-navigation demo rendered as a vertical list                                              | Bottom-nav styles moved outside the mobile media query; only visibility is responsive                 |

After the fixes: E2E 63/63 and a full screenshot regeneration; the screens above were re-inspected.

## Known visual gaps

- Full-page captures show the fixed bottom nav mid-page on mobile, and on desktop the sticky sidebar's background stops at the viewport height. Both are capture artifacts, not layout bugs.
- zh-CN copy is machine-assisted and pending native review; line breaking looked correct in the screens checked.
- Not every one of the 416 images was looked at individually.
