# UI variant: current ("Pacific")

Baseline for the UI concept comparison. Branch `ui/current` holds the UI exactly as it ships on `main`. No UI code differs. The other concept branches are compared against this one.

## Source

| Item                | Value                                                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Tool                | None. This is the in-house design system, written in code                                                                     |
| Project link        | n/a (repository `pajarito-design-system`, branch `ui/current`)                                                                |
| Design system files | `src/tokens.ts` (generates `dist/tokens.css`), `src/components.css`, `src/shell.css`                                          |
| App files           | `apps/web/src/layouts/*.astro`, `apps/web/src/components/*.astro`, `apps/web/src/styles/app.css`, `apps/web/src/scripts/*.ts` |
| Docs                | `DESIGN-SYSTEM.md`, `COMPONENT-LIBRARY.md`, `INTERACTION-PATTERNS.md`, `SCREEN-INVENTORY.md`                                  |
| Fonts               | `@fontsource-variable/inter`, `@fontsource-variable/manrope`, `@fontsource/noto-sans-sc` (400, 700)                           |
| Stack               | Astro (SSR), vanilla CSS with `--pj-*` variables, vanilla TypeScript for enhancements. No React, no Tailwind                  |

## Screens

The source is the app itself, so every screen is covered. There are no adapted screens.

| Area             | Screens (routes)                                                                                                                                                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public and auth  | `/` landing, `/login` (password and 6-digit code tabs), `/invite`, `/forgot-password`, `/reset-password`, `/suspended`, 404, 500                                                                                                                                                              |
| Professional app | `/app` dashboard, `/app/discover`, `/app/demands/new`, `/app/demands/[id]`, `/app/demands/[id]/edit`, `/app/my-demands`, `/app/proposals`, `/app/proposals/[id]`, `/app/connections`, `/app/connections/[id]`, `/app/notifications`, `/app/profile`, `/app/team` (org admin), `/app/settings` |
| Administration   | `/admin`, `/admin/organizations`, `/admin/organizations/[id]`, `/admin/users`, `/admin/users/[id]`, `/admin/invitations`, `/admin/moderation`, `/admin/audit`                                                                                                                                 |
| Non-visual       | `/api/health`, `/api/preferences`, `/auth/callback`, `/logout`, redirects `/app/proposals/received` and `/sent`                                                                                                                                                                               |

## Tokens

Source of truth: `pajarito-design-system/src/tokens.ts`. CSS variables are `--pj-<role>` for color and `--pj-<group>-<name>` for the rest. Dark is the default (`:root`). Light applies with `<html data-theme="light">`, or when the OS prefers light and `data-theme` is not `dark`.

### Brand palette (fixed)

| Name             | Hex       |
| ---------------- | --------- |
| Pacific Midnight | `#111D2B` |
| Deep Ocean       | `#20343F` |
| Pacific Mint     | `#79C9B4` |
| Ocean Teal       | `#329783` |
| Sea Foam         | `#E9F2F4` |

### Color roles

| Role                         | Dark                  | Light                 |
| ---------------------------- | --------------------- | --------------------- |
| `bg`                         | `#111D2B`             | `#F4F8F9`             |
| `surface`                    | `#1B2B39`             | `#FFFFFF`             |
| `surfaceRaised`              | `#20343F`             | `#FFFFFF`             |
| `surfaceSunken`              | `#0C1622`             | `#E9F2F4`             |
| `surfaceAccent`              | `#203C40`             | `#E2F2ED`             |
| `border`                     | `#354957`             | `#CFDDE2`             |
| `borderStrong`               | `#5F7988`             | `#728995`             |
| `text`                       | `#E9F2F4`             | `#111D2B`             |
| `textMuted`                  | `#A6BDC7`             | `#3E5664`             |
| `textSubtle`                 | `#8FA8B3`             | `#566E7B`             |
| `accent`                     | `#79C9B4`             | `#1F6B5C`             |
| `accentHover`                | `#97D8C6`             | `#185649`             |
| `onAccent`                   | `#111D2B`             | `#FFFFFF`             |
| `accentText`                 | `#79C9B4`             | `#1C6455`             |
| `brandMark`                  | `#79C9B4`             | `#329783`             |
| `focus`                      | `#79C9B4`             | `#1F6B5C`             |
| `warning` / `warningSurface` | `#E6BD66` / `#3A3326` | `#7E5200` / `#FBF0D9` |
| `danger` / `dangerSurface`   | `#E7A8A8` / `#3B2D32` | `#A33A3A` / `#FBEAEA` |
| `success` / `successSurface` | `#79C9B4` / `#1E3A3A` | `#1C6455` / `#E2F2ED` |
| `info` / `infoSurface`       | `#9CC7DE` / `#1D3242` | `#1F5878` / `#E4F0F7` |
| `overlay`                    | `rgba(5,10,16,0.72)`  | `rgba(17,29,43,0.48)` |

`tokens.test.ts` checks 25 foreground/background pairs per theme: text roles at 4.5:1, focus ring, strong border and accent at 3:1.

### Typography

| Token                      | Value                                                                                                                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font.brand`               | Manrope Variable, then Inter Variable, system-ui. Headings and the wordmark                                                                                                            |
| `font.ui`                  | Inter Variable, system-ui, Segoe UI, Roboto. Body and controls                                                                                                                         |
| `font.zh`                  | Noto Sans SC, PingFang SC, Microsoft YaHei                                                                                                                                             |
| `font.mono`                | ui-monospace, SF Mono, Menlo, Consolas                                                                                                                                                 |
| Weights                    | regular 400, medium 500, semibold 600, bold 700                                                                                                                                        |
| Scale (size / line height) | xs 12/16, sm 13/20, base 15/24 (body), md 16/24, lg 18/28, xl 20/28, 2xl 24/32, 3xl 30/36, 4xl 38/44, 5xl 52/56                                                                        |
| Helpers                    | `pj-h1` 30, `pj-h2` 24, `pj-h3` 18, `pj-display` 38 bold with -0.03em tracking, `pj-eyebrow` 12 uppercase with 0.08em tracking in `accentText`, `pj-num` / `pj-money` tabular numerals |

### Spacing, radii, shadows, motion, layout

| Group             | Values                                                                                                                                                                                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Space (4 px base) | 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 (keys 0-6, 8, 10, 12, 16, 20)                                                                                                                                                                                   |
| Radius            | `sm` 8, `md` 12, `lg` 16, `pill` 999                                                                                                                                                                                                                        |
| Shadows           | No shadow tokens. Hard-coded in `components.css`: focus ring `0 0 0 3px` of `focus` at 30%; menus `0 8px 24px rgba(0,0,0,.18)`; toasts and popovers `0 16px 40px rgba(0,0,0,.28)`; dialogs `0 24px 64px rgba(0,0,0,.32)`. Cards are flat with a 1 px border |
| Motion            | 120 / 180 / 240 ms (`fast` / `base` / `slow`), one curve `cubic-bezier(0.2, 0, 0, 1)`. `prefers-reduced-motion` sets all to 0 ms                                                                                                                            |
| Breakpoints       | 320, 390, 430, 768, 1024, 1280, 1440, 1920                                                                                                                                                                                                                  |
| Layout            | sidebar 248, rail 76, bottom nav 64, content max 1200 (wide 1440), touch target 44                                                                                                                                                                          |

## Components and layout

### Shell (`shell.css`, `AppLayout.astro`)

| Width     | Navigation                                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 1280    | Full sidebar, 248 px: brand, primary nav, "Publish" button, user card, sign out                                                                                 |
| 1024-1279 | Compact sidebar, 216 px                                                                                                                                         |
| 768-1023  | Icon rail, 76 px. Labels become visually hidden                                                                                                                 |
| < 768     | Sticky top bar (brand, notifications bell) with a back button, plus a fixed 5-item bottom nav: Home, Discover, Publish (raised accent icon), Proposals, Profile |

- Sidebar nav: Home, Discover, My demands, Proposals, Connections, Notifications (unread count badge), Team (org admins only), Account. Admins get an extra "Admin" group. Active link uses `aria-current="page"` on `surfaceAccent`.
- Top bar: breadcrumbs at ≥ 768, notifications icon button with unread dot. Content is centered, max 1200, with `pj-page-head` (title, subtitle, actions).
- Public pages use `PublicLayout` (top bar with brand, locale switcher, theme toggle, login; footer). Admin pages use `AdminLayout` (inside the app shell, a tab bar and a privacy notice).
- Skip link in `BaseLayout`. Offline banner under the top bar.

### CSS components (`pj-` classes)

| Group          | Classes                                                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Typography     | `pj-h1..h3`, `pj-display`, `pj-eyebrow`, `pj-muted`, `pj-subtle`, `pj-wordmark`                                                                                                                                    |
| Layout helpers | `pj-stack`, `pj-row`, `pj-between`, `pj-divider`                                                                                                                                                                   |
| Buttons        | `pj-btn` with `--primary`, `--ghost`, `--danger`, `--sm`, `--block`; `pj-icon-btn`; `aria-busy` shows a spinner                                                                                                    |
| Forms          | `pj-field`, `pj-label`, `pj-hint`, `pj-error-text`, `pj-input`, `pj-select`, `pj-textarea`, currency input group, `pj-search`, `pj-fieldset`, `pj-form-grid`, `pj-check`, `pj-switch`, `pj-segmented`, `pj-choice` |
| Surfaces       | `pj-card` (`--accent`, `--flush`, `--interactive`)                                                                                                                                                                 |
| Status         | `pj-badge` (`--active`, `--pending`, `--info`, `--success`, `--danger`, `--neutral`, `--plain`), `pj-count`, `pj-tag`, `pj-chip`                                                                                   |
| Navigation     | `pj-tabs` / `pj-tab`, `pj-breadcrumbs`, `pj-nav`, `pj-bottom-nav`                                                                                                                                                  |
| Domain         | `pj-demand` card (`__meta`, `__title`, `__budget`, `__facts`, `__foot`), `pj-comment`, `pj-steps` / `pj-step` (four-step proposal stepper)                                                                         |
| Data           | `pj-dl`, `pj-table`, `pj-table-wrap`, `pj-table--stack` (stacks on mobile)                                                                                                                                         |
| Identity       | `pj-avatar` (initials; eye-off icon for anonymous)                                                                                                                                                                 |
| Feedback       | `pj-notice` (`--warning`, `--danger`, `--success`, `--privacy`), `pj-toast`, `pj-state` (empty, `--error`, `--permission`), `pj-skeleton`                                                                          |
| Overlays       | `pj-dialog`, `pj-drawer`, `pj-sheet`, all native `<dialog>`. Drawer and sheet become bottom sheets below 768                                                                                                       |

Not used by app pages: `pj-skeleton`, `pj-display`, `pj-switch` (per COMPONENT-LIBRARY.md). `pj-drawer` is used, by Discover.

### Astro components

`Brand`, `Icon` (Lucide outline registry), `DemandCard`, `DemandSummary`, `DemandForm` (edit and server-rendered review step), `FilterForm`, `PrivacyTextarea`, `ConfirmDialog`, `StatusBadge`, `Stepper`, `State`, `Toast`, `FormError`, `ThemeToggle`, `LocaleSwitcher`, `AccountNav`, `InviteForm`, `OrganizationForm`, `PendingInvitations`, `TeamMembers`.

### Pattern by screen type

| Pattern                | Implementation                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Lists                  | `pj-demand` cards in a single column (`pj-card-list`); tables with `pj-table--stack` for admin and team                     |
| Cards                  | 1 px border on `surface`, radius 12-16, no shadow; interactive cards highlight the border                                   |
| Detail                 | `/app/demands/[id]` is a full page with `DemandSummary`. On Discover at ≥ 768 the same summary opens in a right-hand drawer |
| Forms                  | Stacked `pj-field` with label, hint and inline error; sections as `pj-form-section`; sticky action bar on mobile            |
| Dialogs                | `ConfirmDialog` centered; filters sheet; drawer                                                                             |
| Empty and error states | `State` with icon, title, body and an action. Error uses `role="alert"`; permission renders as a 404                        |
| Landing                | `pj-hero` with art, steps grid, privacy section, calls to action                                                            |

## Interaction patterns

| Pattern                | Behaviour                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Post/Redirect/Get      | Every mutation is a `<form method="post">`. Invalid input re-renders with 422 and field errors; success sets a one-shot `pj_flash` cookie and redirects with 303                                                                                                                                                                                   |
| Toasts                 | One-shot flash in a polite live region; dismiss button and 7 s auto-removal with JS                                                                                                                                                                                                                                                                |
| Confirm dialogs        | Trigger is a link to `?confirm=<id>#dlg-<id>` (server renders the open dialog). With JS it calls `showModal()` and focuses the dialog. Used for close, archive, accept, decline, withdraw                                                                                                                                                          |
| Discover detail drawer | At ≥ 768 with JS, a plain click on a card title fetches `/app/demands/:id?fragment=1` into a right drawer (`[data-demand-drawer]`), sets `?selected=<id>` through `replaceState`, and closes on ×, Esc or backdrop. Below 768, without JS, or with a modifier click, it navigates to the detail page. `?selected=` renders the drawer open on load |
| Filters                | A GET form; the URL is the only state. Persistent pane at ≥ 1024; below that a "Filters (n)" button opens a bottom sheet (`#filters-sheet`, works through `:target` without JS). Removable chips, "Clear all", sort select and locale select autosubmit with JS                                                                                    |
| Scope tabs, pagination | Plain links                                                                                                                                                                                                                                                                                                                                        |
| Review step            | Create and edit demand go through a server-rendered review (Edit again, Save draft, Publish)                                                                                                                                                                                                                                                       |
| Autosave               | `data-autosave` stores the create form in `localStorage` after 400 ms; offers restore and discard                                                                                                                                                                                                                                                  |
| Live privacy hints     | `PrivacyTextarea` runs the shared privacy rules on input, with a polite live region and a character counter. Advisory only                                                                                                                                                                                                                         |
| Duplicate submit       | Idempotency key plus client `aria-busy` spinner                                                                                                                                                                                                                                                                                                    |
| Offline banner         | `online`/`offline` events toggle a status banner                                                                                                                                                                                                                                                                                                   |
| Theme and language     | Forms POST to `/api/preferences`; the server sets `data-theme` on `<html>`. Theme cycles system, dark, light                                                                                                                                                                                                                                       |
| Copy to clipboard      | `data-copy` for the invitation link                                                                                                                                                                                                                                                                                                                |
| Keyboard               | Native only (Tab, Esc in dialogs, Enter). No command palette, no shortcuts, no saved views, no sentence filters                                                                                                                                                                                                                                    |
| No JS                  | Every action works with links and forms. Scripts live in `apps/web/src/scripts/` (autosave, discover, enhance, privacy-fields)                                                                                                                                                                                                                     |

Note: `docs/INTERACTION-PATTERNS.md` still describes Discover as an inline master-detail pane at ≥ 1280. The code (`scripts/discover.ts`) opens a drawer at ≥ 768. This file follows the code.

## Mapping

Baseline, so each element maps to itself.

| Element                                | Token / class                                                         | File                                              |
| -------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------- |
| Colors                                 | `--pj-<role>`                                                         | `pajarito-design-system/src/tokens.ts`            |
| Type, space, radius, motion            | `--pj-text-*`, `--pj-space-*`, `--pj-radius-*`, `--pj-motion-*`       | `tokens.ts`                                       |
| Buttons, forms, cards, badges, dialogs | `pj-*`                                                                | `pajarito-design-system/src/components.css`       |
| Sidebar, rail, top bar, bottom nav     | `pj-shell`, `pj-sidebar`, `pj-topbar`, `pj-bottom-nav`                | `src/shell.css`, `layouts/AppLayout.astro`        |
| Page compositions                      | `pj-dashboard`, `pj-discover-*`, `pj-hero`, `pj-auth-card` and others | `apps/web/src/styles/app.css`                     |
| Demand list item                       | `pj-demand`                                                           | `components/DemandCard.astro`                     |
| Drawer                                 | `pj-drawer`                                                           | `pages/app/discover.astro`, `scripts/discover.ts` |

## What was not replicated

n/a, baseline.
