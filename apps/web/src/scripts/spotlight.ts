/**
 * Spotlight (⌘K / Ctrl+K): a search dialog that submits to /app/discover and lists the primary
 * navigation links. Arrow keys move through the links. Without JS the sidebar trigger is a plain
 * link to Discover.
 */
const dialog = document.querySelector<HTMLDialogElement>('[data-spotlight]');

if (dialog) {
  const input = dialog.querySelector<HTMLInputElement>('input[name=q]');
  const items = () => [...dialog.querySelectorAll<HTMLAnchorElement>('.pj-spotlight__item')];

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else {
        dialog.showModal();
        input?.focus();
      }
    }
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLAnchorElement);
    const next = e.key === 'ArrowDown' ? (list[i + 1] ?? list[0]) : i <= 0 ? input : list[i - 1];
    e.preventDefault();
    next?.focus();
  });
}
