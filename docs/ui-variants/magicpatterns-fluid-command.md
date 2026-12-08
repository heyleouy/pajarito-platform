# UI variant: Magic Patterns "Fluid Command"

Branch `ui/magicpatterns-fluid-command` (platform and design system). The running app reads as the Fluid Command concept; routes, forms, POST endpoints, validation, permissions and i18n are unchanged.

## Source

- Tool: Magic Patterns, https://www.magicpatterns.com/os/3wQe8bn1Znfsn3Vifw9X73 (React + Tailwind, read-only export in `pajarito-master-workspace/design-sources/magicpatterns/raw/`).
- Prototype `4av3J2WdR6VYctxKjAjpH2` (tokens in `index.css`, navigation in `index.tsx`), shell in `shared/fluid/Shell.tsx`.
- Frames: Marketplace Desktop `snkkebc9cpMvmwKRGboYaB`, Marketplace Mobile `mkeg5Z8hABtsStS4LbwbCE`, Mis pedidos `gptvgryvpQBotH3ZyagocH`, Publicar pedido `6WzmbJTa3dGjRc9G1Ctiow`, Propuestas `hCNjzKPWvZCEuPURWk8RFL`, Conexiones `8cxvC7ZQGJAuoFdtRuiJRW`, Notificaciones `oXn8bg8JCWUqVD9eQrPniv`, Perfil `cC6syEDFPB9yfMUbaDdKU3`.
- Docs: "Código · Fluid Command", "Código · Shared", and the tool handoff (floating window, ⌘K navigation, filters as tokens).
- Renders: `design-sources/renders/magicpatterns-fluid-command/`.

## Screens

- Covered by the source: explore (desktop and mobile), my demands, new demand, proposals, connections, notifications, profile.
- Adapted from its language: dashboard, demand detail, edit demand, proposal detail, connection detail, settings, team, admin, login, landing, invite, password reset, error pages.

## Tokens

Defined in `pajarito-design-system/src/tokens.ts`; `dist/tokens.css` is generated.

| Role                            | Dark                                          | Light                                                                                      |
| ------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `bg` (the "room")               | `#0C131B` Pacific Deep                        | `#E9F2F4` Sea Foam                                                                         |
| `surface` (the window)          | `#111D2B`                                     | `#FFFFFF`                                                                                  |
| `surfaceRaised`                 | `#182630`                                     | `#F5F8F8`                                                                                  |
| `surfaceSunken`                 | `#0C131B`                                     | `#EDF3F4`                                                                                  |
| `surfaceAccent` (selection)     | `#17313A`                                     | `#E2F2ED`                                                                                  |
| `border` (hairline)             | `#233443`                                     | `#DDE6E9`                                                                                  |
| `glass`, `glassHighlight` (new) | `rgba(24,38,48,.66)`, `rgba(233,242,244,.06)` | `rgba(255,255,255,.72)`, `rgba(255,255,255,.8)`                                            |
| `accent`                        | Pacific Mint `#79C9B4`                        | `#1F6B5C` (derived; the concept uses Midnight as light CTA, applied to `.pj-btn--primary`) |

- Typography: Manrope for display, Inter for UI (same as the concept); Noto Sans SC for zh. Scale unchanged (12 to 52 px); rows use 14 px titles and 12.5 px facts, nav 13 px.
- Spacing: existing 4 px scale.
- Radii: sm 8, md 12, lg 18 (the window), pill; rows and inputs 10.
- Shadows: window `0 0 0 1px border, 0 30px 80px -30px rgba(0,0,0,.5)`; glass `inset highlight, hairline ring, 0 18px 50px -12px`.
- Motion: existing 120/180/240 ms.

## Components and layout

- Shell: the sidebar is gone. A sticky top bar holds the wordmark, a centered glass capsule (Explorar, Mis pedidos, Propuestas, Conexiones), and on the right Publicar pedido, theme, notifications bell and an avatar menu. Content sits in one rounded opaque window (`.pj-main`) inside the dark room.
- Avatar menu (`details[data-menu]`, works without JS): Inicio, Cuenta, Equipo (org admins), Admin, Cerrar sesión. This replaces the sidebar links that the capsule does not carry.
- Mobile (< 768): slim top bar and a floating glass capsule at the bottom with the existing five items (Inicio, Explorar, Publicar, Propuestas, Perfil).
- Lists: demand cards are now dense hairline rows (title and budget, facts below, ref, status and proposals at the right); hover and selection use `surfaceRaised` and `surfaceAccent`.
- Cards and panels use raised fill without borders; buttons and inputs use 10 px radius; icon buttons are round.
- Menus and dialogs use the glass material (with `prefers-reduced-transparency` fallback).
- Detail: the existing drawer is kept (slides over the window, rounded edge).
- Empty states, toasts, forms: existing components, re-skinned by the tokens.

## Interaction patterns

- ⌘/Ctrl+K focuses the search field on Discover, or goes to Discover elsewhere. `/` focuses search outside fields (`src/scripts/shortcuts.ts`).
- Filters stay as the existing GET form (shareable URLs); everything works without JS.

## Mapping

| Source element                  | Implementation                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------- |
| `.pj-dark` / `.pj-light` tokens | `themes.dark` / `themes.light` in `tokens.ts`                                     |
| `.material` glass               | `.pj-material` in `shell.css`; `--pj-glass*` tokens                               |
| `FluidShell` header and capsule | `layouts/AppLayout.astro`, `.pj-topbar`, `.pj-sidebar` (capsule), `.pj-nav__link` |
| Window `main`                   | `.pj-main` in `shell.css`                                                         |
| Mobile floating capsule         | `.pj-bottom-nav` in `shell.css`                                                   |
| Publicar pedido ⌘N              | `.pj-publish` (no ⌘N hint; see below)                                             |
| Avatar "VP"                     | `.pj-avatar-btn` + `.pj-menu`                                                     |
| Demand rows                     | `.pj-demand` overrides at the end of `components.css`                             |
| ⌘K                              | `scripts/shortcuts.ts`                                                            |

## What was not replicated

- Split list and detail pane on Discover: the app opens detail in its existing drawer (tested behavior, and detail loads by fragment fetch).
- Sentence-style filter tokens inside the search bar and the bottom action bar ("Enviar propuesta P"): need new UI text in four locales and a rewrite of the GET filter form; the existing filter pane and chips remain.
- Saved views, row-by-row keyboard navigation, ⌘N and the action hints footer: the keys would clash with the browser or need new copy; skipped.
- Command palette with ⌘K: only focuses search, because a palette needs new localized text.
- Grouped "Hoy / Ayer" list headings and infinite scroll: the app paginates server-side.
- Mock data and the placeholder bird mark: the real brand mark is kept.
- Fonts: same families as the concept (Inter, Manrope), self-hosted through `@fontsource`.
