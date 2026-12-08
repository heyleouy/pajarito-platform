# Accessibility (target: WCAG 2.2 AA)

## Automated

- `e2e/accessibility.spec.ts` runs axe-core (tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) on 16 pages × dark/light plus proposal/connection detail pages. Last run: **0 violations**.
- Design-system tests check contrast of every semantic text/surface pair in both themes (≥4.5:1 text, ≥3:1 UI/focus). The live table is in the showcase.

## Built in

- Skip link, landmark structure, one `h1` per page, breadcrumbs with `aria-current`.
- Visible 2 px focus ring on every interactive element; targets ≥44 px on touch layouts (`--pj-layout-touch-target`).
- Forms: labels, `aria-describedby` hints, `aria-invalid`, error summary with `role="alert"`, server-side validation that works without JavaScript.
- Status is never color-only: badges carry text and a dot; the stepper has text labels.
- Dialogs use native `<dialog>` with a no-JS fallback page (`?confirm=`).
- Toasts use `role="status"`; the offline banner is announced.
- `prefers-reduced-motion` disables transitions; themes follow `prefers-color-scheme` until the user chooses.
- `lang` follows the locale (`es-UY`, `en-US`, `pt-BR`, `zh-CN`); Noto Sans SC for Chinese.

## Not verified (manual work before a public launch)

- Screen-reader pass (VoiceOver iOS/macOS, NVDA) — not executed in this environment.
- 200 %/400 % zoom and text-spacing overrides — spot-checked through 320 px screenshots only.
- Keyboard-only walk-through of the full scenario — partially covered by E2E, not a manual audit.
