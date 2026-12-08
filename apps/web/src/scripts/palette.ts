/**
 * ⌘K palette (progressive enhancement). Filters the server-rendered route links, moves with the
 * arrow keys, and turns free text into a Discover search. No-JS: the sidebar search link goes to
 * /app/discover, where the same search field lives.
 */
const dialog = document.querySelector<HTMLDialogElement>('[data-palette]');
const input = dialog?.querySelector<HTMLInputElement>('[data-palette-input]');
const empty = dialog?.querySelector<HTMLElement>('[data-palette-empty]');
const template = dialog?.dataset.searchLabel ?? '{q}';

if (dialog && input) {
  const list = dialog.querySelector<HTMLElement>('[data-palette-list]')!;
  const items = [...dialog.querySelectorAll<HTMLAnchorElement>('[data-palette-item]')];
  const searchItem = document.createElement('a');
  searchItem.className = 'pj-palette__item';
  searchItem.setAttribute('data-palette-item', '');
  const searchRow = document.createElement('li');
  searchRow.hidden = true;
  searchRow.append(searchItem);
  list.append(searchRow);
  items.push(searchItem);
  let active = 0;

  const rows = () => items.filter((i) => !i.parentElement!.hidden);

  const highlight = () => {
    const visible = rows();
    active = Math.max(0, Math.min(active, visible.length - 1));
    for (const i of items) i.removeAttribute('aria-selected');
    visible[active]?.setAttribute('aria-selected', 'true');
    visible[active]?.scrollIntoView({ block: 'nearest' });
  };

  const filter = () => {
    const q = input.value.trim();
    const needle = q.toLocaleLowerCase();
    for (const i of items) if (i !== searchItem) i.parentElement!.hidden = !!needle && !i.textContent!.toLocaleLowerCase().includes(needle);
    searchRow.hidden = !q;
    if (q) {
      searchItem.textContent = template.replace('{q}', q);
      searchItem.href = `/app/discover?q=${encodeURIComponent(q)}`;
    }
    if (empty) empty.hidden = rows().length > 0;
    active = 0;
    highlight();
  };

  input.addEventListener('input', filter);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active += e.key === 'ArrowDown' ? 1 : -1;
      highlight();
    } else if (e.key === 'Enter') {
      const row = rows()[active];
      if (row) {
        e.preventDefault();
        location.href = row.href;
      }
    }
  });
  dialog.addEventListener('close', () => {
    input.value = '';
  });
  // Opened by ⌘K or by the sidebar's data-open-dialog link: reset the list whenever it opens.
  new MutationObserver(() => {
    if (dialog.open) {
      filter();
      input.focus();
    }
  }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else dialog.showModal();
    }
  });
}
