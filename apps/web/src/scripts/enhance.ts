/**
 * Progressive enhancement shared by every page. Everything here is optional: pages
 * work with plain links and form POSTs when JavaScript is unavailable.
 */

// Duplicate-submission guard. Buttons are not disabled (that would drop the submitter's
// name/value from the request); repeated submits are cancelled instead.
document.addEventListener(
  'submit',
  (e) => {
    const form = e.target as HTMLFormElement;
    if (form.dataset.submitting === 'true') {
      e.preventDefault();
      return;
    }
    if (e.defaultPrevented) return;
    form.dataset.submitting = 'true';
    const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
    submitter?.setAttribute('aria-busy', 'true');
    // Re-enable if the navigation is cancelled (e.g. user stays on page after a download).
    window.setTimeout(() => {
      form.dataset.submitting = 'false';
      submitter?.removeAttribute('aria-busy');
    }, 8000);
  },
  false,
);

// Confirmation dialogs: links to ?confirm=x#… render an open <dialog> server-side; with JS
// we open the same dialog in place.
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const opener = target.closest<HTMLElement>('[data-open-dialog]');
  if (opener) {
    const dialog = document.getElementById(opener.dataset.openDialog!) as HTMLDialogElement | null;
    if (dialog) {
      e.preventDefault();
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[autofocus], textarea, input:not([type=hidden]), select, button')?.focus();
    }
    return;
  }
  const closer = target.closest<HTMLElement>('[data-close-dialog]');
  if (closer) {
    const dialog = closer.closest('dialog');
    if (dialog?.open) {
      e.preventDefault();
      dialog.close();
    }
    return;
  }
  const copy = target.closest<HTMLElement>('[data-copy]');
  if (copy) {
    const value = (document.getElementById(copy.dataset.copy!) as HTMLInputElement | null)?.value;
    if (value) {
      void navigator.clipboard?.writeText(value).then(() => {
        const label = copy.querySelector('[data-copy-label]');
        if (label) label.textContent = copy.dataset.copiedText ?? label.textContent;
      });
    }
    return;
  }
  if (target.closest('[data-dismiss-toast]')) target.closest('[data-toast]')?.remove();
});

// Server-rendered open dialogs (no-JS fallback) become modal when JS is available.
for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open][data-modal]')) {
  dialog.close();
  dialog.showModal();
}
// Clicking the backdrop closes a dialog.
for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog')) {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}

// Selects that change a GET filter submit immediately.
for (const el of document.querySelectorAll<HTMLSelectElement>('select[data-autosubmit]')) {
  el.addEventListener('change', () => el.form?.requestSubmit());
}

// Toasts dismiss themselves after a while (still announced by the live region).
for (const toast of document.querySelectorAll<HTMLElement>('[data-toast]')) {
  window.setTimeout(() => toast.remove(), 7000);
}

// Offline state banner.
const banner = document.querySelector<HTMLElement>('[data-offline-banner]');
const syncOnline = () => {
  if (banner) banner.hidden = navigator.onLine;
};
window.addEventListener('online', syncOnline);
window.addEventListener('offline', syncOnline);
syncOnline();

// Search shortcut: Cmd/Ctrl+K focuses the page's search field, or jumps to Explorar's. Only on pages
// with the app shell, and never away from a field the user is typing in.
const searchLink = document.querySelector<HTMLAnchorElement>('[data-focus-search]');
const hint = searchLink?.querySelector('kbd');
if (hint && !/Mac|iPhone|iPad/.test(navigator.platform)) hint.textContent = 'Ctrl K';
document.addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k' || e.altKey || e.shiftKey) return;
  const field = document.querySelector<HTMLInputElement>('input#q');
  if (!field && !searchLink) return;
  const typing = Boolean((e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]'));
  if (!field && typing) return;
  e.preventDefault();
  if (field) field.focus();
  else location.href = searchLink!.href;
});
