# Design system

The Pacific design system lives in its own repository: **`pajarito-design-system`** (see its `README.md`). This page summarizes how the platform consumes it.

## Consumption

| What         | How                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Package      | `"@pajarito/design-system": "link:../../../pajarito-design-system"` in `apps/web/package.json`                                                   |
| CSS          | `import '@pajarito/design-system/pajarito.css'` in `layouts/BaseLayout.astro` (tokens + components + shell)                                      |
| Brand assets | `@pajarito/design-system/brand/*.svg` (isotype dark/light variants, app icon used as favicon)                                                    |
| Tokens in TS | `@pajarito/design-system` / `./tokens` exports `brand`, `themes`, `space`, `radius`, `font`, `text`, `weight`, `motion`, `breakpoints`, `layout` |
| App layer    | `apps/web/src/styles/app.css`: page compositions using `var(--pj-*)` tokens only                                                                 |

The design system's `dist/` must be built (`pnpm build` in `pajarito-design-system`) before the platform builds. The build copies brand SVGs from `pajarito-brand-kit` after verifying `CHECKSUMS.sha256`, and fails on a mismatch.

## Tokens

Source of truth: `pajarito-design-system/src/tokens.ts`. `scripts/build.ts` generates `dist/tokens.css` and `dist/tokens.json`.

| Group                          | Content                                                                                                                                                                                                                                                                                  |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brand`                        | The five approved colors: Pacific Midnight `#111D2B`, Deep Ocean `#20343F`, Pacific Mint `#79C9B4`, Ocean Teal `#329783`, Sea Foam `#E9F2F4`. A test asserts they never change                                                                                                           |
| `themes.dark` / `themes.light` | 25 semantic roles each (`bg`, `surface`, `surfaceRaised`, `surfaceSunken`, `surfaceAccent`, `border`, `borderStrong`, `text`, `textMuted`, `textSubtle`, `accent`, `accentHover`, `onAccent`, `accentText`, `brandMark`, `focus`, `warning*`, `danger*`, `success*`, `info*`, `overlay`) |
| `space`                        | 4 px scale: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80                                                                                                                                                                                                                                  |
| `radius`                       | 8, 12, 16, pill                                                                                                                                                                                                                                                                          |
| `font`                         | Manrope (brand), Inter (UI), Noto Sans SC (zh), system mono                                                                                                                                                                                                                              |
| `text`                         | xs 12 → 5xl 52 px with line heights                                                                                                                                                                                                                                                      |
| `motion`                       | 120 / 180 / 240 ms, one easing curve                                                                                                                                                                                                                                                     |
| `breakpoints`                  | 320, 390, 430, 768, 1024, 1280, 1440, 1920                                                                                                                                                                                                                                               |
| `layout`                       | sidebar 248, rail 76, bottom nav 64, content 1200, touch target 44 px                                                                                                                                                                                                                    |

CSS variables follow `--pj-<group>-<name>` for static tokens (e.g. `--pj-space-4`) and `--pj-<role>` for colors (e.g. `--pj-surface-raised`).

## Theming

- Dark is the default (`:root`).
- Light applies when `<html data-theme="light">`, or when the OS prefers light and `data-theme` is not `dark`.
- The web server sets `data-theme` from the profile or cookie; `system` leaves it unset.
- `prefers-reduced-motion: reduce` sets all motion tokens to 0 ms.

## Contrast

`src/tokens.test.ts` checks 25 foreground/background pairs in both themes: text roles at ≥ 4.5:1, focus ring, strong border and accent at ≥ 3:1 (WCAG 1.4.11). The light theme is derived for contrast without changing the brand palette (for example, the light accent is `#1F6B5C`, not Pacific Mint).

## Showcase

`pajarito-design-system/showcase/` is an independent Astro site being built separately. Run it with `pnpm showcase:dev` (port 4410).

See [COMPONENT-LIBRARY.md](COMPONENT-LIBRARY.md) for the component list and [DESIGN-DECISIONS.md](DESIGN-DECISIONS.md) for rationale.
