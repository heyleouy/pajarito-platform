# Interaction patterns

Rule: every action works with plain HTML links and forms. JavaScript (vanilla TypeScript in `apps/web/src/scripts/`, loaded as external bundles under a nonce CSP) only improves the experience. No React islands are used.

## Post/Redirect/Get with flash messages

All mutations are `<form method="post">` to the page itself, with an `intent` field when a page has several actions.

1. The page parses the form with a Zod contract from `@pajarito/domain`.
2. **Invalid input:** the page re-renders with HTTP 422, the submitted values, a summary notice (`role="alert"`) and per-field errors linked by `aria-describedby`.
3. **Valid input:** the page calls the RPC. On success it sets a one-shot flash cookie (`pj_flash`, httpOnly, 60 s, key validated against `^[\w.]+$`) and redirects with **303**.
4. **RPC error:** field-level codes (e.g. `contact_info_detected`) re-render the form; other codes set an error flash and redirect back.
5. The next page renders the flash in `Toast.astro`.

Helpers: `lib/http.ts` (`readForm`, `formObject`, `setFlash`, `takeFlash`, `flashError`, `safeNext`).

## Server-side review step (publishing)

`DemandForm.astro`, `/app/demands/new`, `/app/demands/[id]/edit`:

1. Edit step: submit with `intent=review`.
2. The server validates and renders a **review** step: the demand as other professionals will see it (`DemandSummary`), a privacy reminder, and all values as hidden fields.
3. Review actions: **Edit again** (`intent=edit`, returns to the form with values), **Save draft** (`intent=draft`), **Publish** (`intent=publish`). When editing an active demand: **Save changes** (`intent=save`).

No data is stored until the final step.

## Duplicate-submission protection

- **Server (authoritative):** idempotency keys. `/app/demands/new` and the proposal form embed a UUID generated at render time; `create_demand` and `submit_proposal` return the existing row for a repeated key. Proposals are also limited to one open per demand.
- **Client:** `scripts/enhance.ts` marks a form as submitting on the first `submit` and cancels later ones. The submitter gets `aria-busy="true"` (spinner). Buttons are not disabled, so the submitter's `name=value` is still sent. The guard resets after 8 s.

## Confirmation dialogs with no-JS fallback

`ConfirmDialog.astro` for close, archive, accept, decline and withdraw.

| Without JS                                                                                                                                            | With JS                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The trigger is a link to `?confirm=<id>#dlg-<id>`. The server renders that `<dialog open>`. Cancel/close are links back to the page without the query | Clicking the trigger (`data-open-dialog`) calls `showModal()`, focuses the first control and prevents navigation. Server-opened dialogs are re-opened as modal on load. Backdrop click and Cancel close it |

The confirm button submits `intent=<action>` to the page. Danger actions use `pj-btn--danger`.

## Autosave (demand form)

`scripts/autosave.ts`, enabled by `data-autosave` on the edit step.

- Saves field values to `localStorage` (`pj:draft:<key>`) 400 ms after typing and on change. Nothing is sent to the server.
- On load, restores a draft younger than 7 days, but only into a pristine **create** form without validation errors. Edit forms never restore.
- Shows a "restored" notice with **Discard**.
- Clicking the final Publish/Save button clears all stored drafts.

Server-side drafts are a separate feature: **Save draft** creates a `draft` demand.

## Live privacy hints

`PrivacyTextarea.astro` + `scripts/privacy-fields.ts`, used for demand requirements, proposal messages and responses.

- On each input, runs `privacyFindings()` from `@pajarito/domain/privacy` (the same rules the database enforces).
- Blocking findings (email, phone, messaging link) show a danger notice and set `aria-invalid`. Possible names show a non-blocking warning.
- Messages are announced through an `aria-live="polite"` region and come from i18n via `data-msg-*` attributes.
- Also updates a character counter.
- Advisory only: the server and the database re-check and reject.

## Discover detail drawer

`scripts/discover.ts`, active at ≥ 768 px:

- A plain click on a card title opens the `#demand-drawer` dialog (`pj-dialog pj-drawer`) as a modal from the right, fetches `/app/demands/:id?fragment=1` (summary HTML only) into it, marks the card `aria-current`, and sets `?selected=<id>` with `history.replaceState`.
- The drawer body is an `aria-live="polite"` region and gets `aria-busy` while loading.
- ×, Esc or the backdrop close it, remove `?selected=` and return focus to the card link.
- On fetch failure it navigates to the full page. Modifier and non-primary clicks are not intercepted.
- Without JS, or below 768 px, the link opens the detail page. A URL with `?selected=` renders the drawer open server-side.

## Filters and bottom sheet

- All filters are a GET form; the URL is the only filter state (`parseSearchParams` / `toQueryString`). Every view is linkable and works without JS.
- ≥ 1024 px: a persistent filters pane.
- < 1024 px: a **Filters (n)** button (`data-open-dialog="filters-sheet"`, `href="#filters-sheet"`) opens a `<dialog class="pj-sheet">`. Without JS, the `#filters-sheet` fragment shows the sheet via `:target`.
- The custom date inputs show only when "custom range" is selected (JS); without JS they are always visible.
- Active filters appear as removable chips; each chip is a link to the URL without that filter. "Clear all" keeps the keyword.
- The sort `<select>` and the public locale switcher autosubmit with JS; a `<noscript>` Apply button covers no-JS.
- Inverted budget ranges are swapped; relevance sort falls back to recent when there is no keyword.

## Toasts

- `Toast.astro` renders inside a persistent `role="status" aria-live="polite"` region.
- Error toasts use the error style and icon.
- With JS: dismiss button, auto-removal after 7 s.

## Offline banner

`AppLayout.astro` includes a hidden `role="status"` banner. `scripts/enhance.ts` shows it on the `offline` event and hides it on `online`. The page content stays as last rendered; there is no offline cache or queued action.

## Theme and language

- Theme toggle and language selectors POST to `/api/preferences`, which sets cookies (and the profile when signed in) and redirects back. The server sets `data-theme` on `<html>`, so there is no flash of the wrong theme and no inline script. `system` follows `prefers-color-scheme`.

## Copy to clipboard

`data-copy="<input id>"` copies the value and swaps the button label (`data-copied-text`). It is used for the invitation link, which an inviter sees once only when the invitation email could not be sent.
