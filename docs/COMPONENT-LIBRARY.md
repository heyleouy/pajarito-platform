# Component library

Two layers:

1. **CSS components** (`pj-` classes) in `pajarito-design-system/src/components.css` and `shell.css`, bundled as `@pajarito/design-system/pajarito.css`. Framework-free, so the same markup works in Astro pages and in the design-system showcase.
2. **Astro components** in `apps/web/src/components/`, which compose those classes with i18n and domain logic.

App-specific compositions live in `apps/web/src/styles/app.css` (tokens only).

## CSS components (design system)

| Group         | Classes                                                                                                                                                                                     | Notes                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Typography    | `pj-h1`, `pj-h2`, `pj-h3`, `pj-display`, `pj-eyebrow`, `pj-muted`, `pj-subtle`, `pj-wordmark`                                                                                               | Manrope headings, Inter UI                                    |
| Numbers       | `pj-money`, `pj-num`, `pj-mono`                                                                                                                                                             | Tabular numerals                                              |
| Layout        | `pj-stack`, `pj-row`, `pj-between`, `pj-divider`                                                                                                                                            | `--pj-stack-gap`, `--pj-row-gap` custom properties            |
| Buttons       | `pj-btn`, `--primary`, `--ghost`, `--danger`, `--sm`, `--block`; `pj-icon-btn`                                                                                                              | `aria-busy="true"` shows a spinner                            |
| Forms         | `pj-field`, `pj-label`, `pj-hint`, `pj-error-text`, `pj-input`, `pj-select`, `pj-textarea`, `pj-input-group--currency`, `pj-search`, `pj-fieldset`, `pj-form-grid`, `pj-check`, `pj-switch` | `aria-invalid` styling                                        |
| Choice        | `pj-segmented`, `pj-choice`                                                                                                                                                                 | Radio/checkbox groups styled as segments                      |
| Surfaces      | `pj-card`, `--accent`, `--flush`, `--interactive`                                                                                                                                           |                                                               |
| Status        | `pj-badge` (`--active`, `--pending`, `--info`, `--success`, `--danger`, `--neutral`, `--plain`), `pj-count`, `pj-tag`                                                                       | Badges always carry text                                      |
| Filters       | `pj-chip`, `pj-chips`, `pj-chips--scroll`                                                                                                                                                   |                                                               |
| Navigation    | `pj-tabs`, `pj-tab`, `pj-skip-link`, shell classes (`pj-shell`, `pj-sidebar`, `pj-nav`, `pj-nav__link`, `pj-topbar`, `pj-breadcrumbs`, `pj-bottom-nav`)                                     | `aria-current` drives active state                            |
| Domain        | `pj-demand` (`__meta`, `__title`, `__budget`, `__facts`, `__foot`, `--closed`), `pj-comment` (`--mine`, `__label`, `__body`), `pj-steps` / `pj-step` (`data-state`)                         |                                                               |
| Data          | `pj-dl`, `pj-table`, `pj-table-wrap`, `pj-table--stack`                                                                                                                                     |                                                               |
| Identity      | `pj-avatar`, `--anon`, `--lg`                                                                                                                                                               | Initials; eye-off icon for anonymous                          |
| Feedback      | `pj-notice` (`--warning`, `--danger`, `--success`, `--privacy`), `pj-toast`, `pj-toast-region`, `pj-state` (`--error`, `--permission`)                                                      |                                                               |
| Overlays      | `pj-dialog` (`__head`, `__body`, `__foot`), `pj-drawer`, `pj-sheet`                                                                                                                         | Native `<dialog>`; drawer/sheet become bottom sheets < 768 px |
| Loading       | `pj-skeleton`                                                                                                                                                                               | Shimmer; static under reduced motion                          |
| Accessibility | `pj-sr-only`                                                                                                                                                                                |                                                               |

Defined but **not used** by app pages: `pj-switch`, `pj-drawer`, `pj-skeleton`, `pj-display`. They exist for the showcase and future screens.

## Astro components (`apps/web/src/components`)

| Component         | Purpose                                                | Key props / behaviour                                                                                                                              |
| ----------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Brand`           | Isotype (dark/light variants) + live wordmark          | `size`, `href`                                                                                                                                     |
| `Icon`            | Single registry of Lucide outline icons                | `name`, `size`                                                                                                                                     |
| `DemandCard`      | Scannable demand card for lists                        | `demand`, `current`, `headingLevel`, `showPublisher`. Shows "confidential client · <category>", own/proposal status, proposal count or closed date |
| `DemandSummary`   | Demand facts block for detail, review and preview      | `demand`, `headingLevel`. Historical and hidden notices                                                                                            |
| `DemandForm`      | Create/edit form and server-rendered review step       | `mode`, `values`, `errors`, `review`, `idempotencyKey`, `status`, `autosaveKey`                                                                    |
| `FilterForm`      | Discover filters (rendered in pane and sheet)          | `idp` id prefix, `filters`, `neighborhoods`. Plain GET form                                                                                        |
| `PrivacyTextarea` | Textarea with live privacy hints and character counter | `id`, `name`, `label`, `maxlength`, `minlength`, `required`, `error`                                                                               |
| `ConfirmDialog`   | Confirmation for consequential actions                 | `id`, `title`, `body`, `confirmLabel`, `intent`, `danger`. Opens server-side via `?confirm=<id>`                                                   |
| `StatusBadge`     | Demand/proposal status badge with text label           | `kind`, `status`; sets `data-status`                                                                                                               |
| `Stepper`         | Four-step proposal lifecycle                           | `status`; hidden for terminal non-match states                                                                                                     |
| `State`           | Empty / error / permission / offline state             | `variant`, `icon`, `title`, `body`, `headingLevel`; error variant has `role="alert"`                                                               |
| `Toast`           | One-shot flash message in a polite live region         | Reads `Astro.locals.flash`                                                                                                                         |
| `FormError`       | Inline field error referenced by `aria-describedby`    | `id`, `code` (falls back to generic)                                                                                                               |
| `ThemeToggle`     | Cycles system → dark → light via POST                  | No JS needed                                                                                                                                       |
| `LocaleSwitcher`  | Locale select (public pages)                           | Autosubmits with JS; Apply button in `<noscript>`                                                                                                  |
| `AccountNav`      | Account section navigation                             | Sign-out button on mobile                                                                                                                          |

Layouts: `BaseLayout` (document, fonts, theme attribute, skip link), `PublicLayout`, `AppLayout` (shell, nav, offline banner, toast, enhance script), `AdminLayout` (tabs + privacy notice).

## Brief coverage (`prompts/02-PRODUCT-DESIGN.md` §17)

| Requested                           | Implemented as                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Buttons, icon buttons               | `pj-btn`, `pj-icon-btn`                                                       |
| Text inputs, selects, search inputs | `pj-input`, `pj-select`, `pj-search`                                          |
| Comboboxes                          | Native `<input list>` + `<datalist>` (neighborhood)                           |
| Currency inputs                     | `pj-input-group--currency` (currency select + numeric input)                  |
| Date range controls                 | Two native `type="date"` inputs, shown for the custom period                  |
| Checkboxes, radios                  | `pj-segmented` / `pj-choice`                                                  |
| Switches                            | CSS only (`pj-switch`), unused                                                |
| Tabs                                | `pj-tabs` (link-based)                                                        |
| Filter chips                        | `pj-chip` (removable, link-based)                                             |
| Status indicators                   | `StatusBadge`, `pj-count`, `pj-dot`                                           |
| Demand cards                        | `DemandCard`                                                                  |
| Proposal cards, connection cards    | List rows (`pj-row-link`) in pages; no dedicated component                    |
| Data tables                         | `pj-table` (admin)                                                            |
| Avatars                             | `pj-avatar`                                                                   |
| Navigation                          | Shell classes in `AppLayout`                                                  |
| Dialogs                             | `ConfirmDialog`, `pj-dialog`                                                  |
| Drawers                             | CSS only, unused                                                              |
| Bottom sheets                       | `pj-sheet` (Discover filters)                                                 |
| Toasts                              | `Toast`                                                                       |
| Notifications                       | `pj-notification` rows                                                        |
| Skeleton loaders                    | CSS only, unused (SSR pages)                                                  |
| Empty, error, permission states     | `State`                                                                       |
| Offline states                      | Offline banner in `AppLayout`; `State variant="offline"` exists but is unused |

The component showcase lives in `pajarito-design-system/showcase/` and is being built separately (`pnpm showcase:dev`, port 4410).
