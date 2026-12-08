/**
 * Global search palette (⌘K / Ctrl+K). Progressive enhancement: the masthead trigger is a plain link to
 * Discover, and the palette is a native <dialog> of links to existing routes plus a GET search form.
 * Typing filters the destinations; ArrowDown/ArrowUp move between the visible links.
 */
const palette = document.querySelector<HTMLDialogElement>('[data-palette]');
const input = palette?.querySelector<HTMLInputElement>('[data-palette-input]');

if (palette && input) {
  const items = [...palette.querySelectorAll<HTMLElement>('[data-palette-item]')];
  const queryRow = palette.querySelector<HTMLElement>('[data-palette-query]');
  const empty = palette.querySelector<HTMLElement>('[data-palette-empty]');
  const visibleLinks = () => [...palette.querySelectorAll<HTMLAnchorElement>('[data-palette-list] li:not([hidden]) a')];

  const render = () => {
    const q = input.value.trim();
    const needle = q.toLowerCase();
    let shown = 0;
    for (const li of items) {
      const match = !needle || (li.dataset.label ?? '').includes(needle);
      li.hidden = !match;
      if (match) shown += 1;
    }
    if (queryRow) {
      queryRow.hidden = q === '';
      const link = queryRow.querySelector<HTMLAnchorElement>('a');
      const label = queryRow.querySelector('span');
      if (link && label) {
        link.href = `/app/discover?q=${encodeURIComponent(q)}`;
        label.textContent = (queryRow.dataset.template ?? '{q}').replace('{q}', q);
      }
    }
    if (empty) empty.hidden = shown > 0 || q !== '';
  };

  input.addEventListener('input', render);
  palette.addEventListener('close', () => {
    input.value = '';
    render();
  });
  palette.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = visibleLinks();
    if (links.length === 0) return;
    e.preventDefault();
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = e.key === 'ArrowDown' ? (at + 1) % links.length : at <= 0 ? -1 : at - 1;
    if (next === -1) input.focus();
    else links[next]?.focus();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!palette.open) palette.showModal();
      input.focus();
    }
  });
}
