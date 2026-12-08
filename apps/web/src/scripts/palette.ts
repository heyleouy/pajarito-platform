/**
 * ⌘K / Ctrl+K command palette (progressive enhancement over the server-rendered <dialog>).
 * - Opens with the shortcut (the trigger link is handled by enhance.ts).
 * - Filters the route links as you type; lists the demands rendered on the current page.
 * - ↑/↓ move between visible items, Enter follows the focused link, or searches Discover.
 */
const dialog = document.querySelector<HTMLDialogElement>('[data-palette]');

if (dialog) {
  const input = dialog.querySelector<HTMLInputElement>('[data-palette-input]')!;
  const commandItems = [...dialog.querySelectorAll<HTMLAnchorElement>('[data-palette-commands] [data-palette-item]')];
  const demandList = dialog.querySelector<HTMLElement>('[data-palette-demands]')!;
  const demandGroup = dialog.querySelector<HTMLElement>('[data-palette-group="demands"]')!;
  const goGroup = dialog.querySelector<HTMLElement>('[data-palette-group="go"]')!;
  const search = dialog.querySelector<HTMLAnchorElement>('[data-palette-search]')!;
  const empty = dialog.querySelector<HTMLElement>('[data-palette-empty]')!;
  const template = search.dataset.template ?? '%q%';
  let demandItems: HTMLAnchorElement[] = [];

  const norm = (s: string) => s.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

  function collectDemands() {
    demandList.replaceChildren();
    demandItems = [];
    for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-demand-link]')) {
      const row = link.closest<HTMLElement>('.pj-demand');
      const ref = row?.querySelector('.pj-demand__ref')?.textContent?.trim() ?? '';
      const item = document.createElement('a');
      item.className = 'pj-cmd__item';
      item.href = link.href;
      item.dataset.paletteItem = '';
      item.dataset.haystack = norm(`${ref} ${row?.textContent ?? ''}`);
      const code = document.createElement('span');
      code.className = 'pj-cmd__ref';
      code.textContent = ref;
      const label = document.createElement('span');
      label.textContent = link.textContent?.trim() ?? '';
      item.append(code, label);
      const li = document.createElement('li');
      li.append(item);
      demandList.append(li);
      demandItems.push(item);
    }
  }

  function visibleItems(): HTMLAnchorElement[] {
    return [...dialog!.querySelectorAll<HTMLAnchorElement>('[data-palette-item], [data-palette-search]')].filter((el) => !el.closest('[hidden]') && !el.hidden);
  }

  function refresh() {
    const q = input.value.trim();
    const needle = norm(q);
    let goShown = 0;
    for (const item of commandItems) {
      const show = !needle || norm(item.textContent ?? '').includes(needle);
      (item.parentElement as HTMLElement).hidden = !show;
      if (show) goShown++;
    }
    goGroup.hidden = goShown === 0;
    let demandsShown = 0;
    for (const item of demandItems) {
      const show = !needle || (item.dataset.haystack ?? '').includes(needle);
      (item.parentElement as HTMLElement).hidden = !show || demandsShown >= 6;
      if (show && demandsShown < 6) demandsShown++;
    }
    demandGroup.hidden = demandsShown === 0;
    search.hidden = !q;
    if (q) {
      search.href = `/app/discover?q=${encodeURIComponent(q)}`;
      search.querySelector('span')!.textContent = template.replace('%q%', q);
    }
    empty.hidden = goShown + demandsShown > 0 || Boolean(q);
  }

  function open() {
    if (dialog!.open) return;
    collectDemands();
    input.value = '';
    refresh();
    dialog!.showModal();
    input.focus();
  }

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    }
  });

  // The trigger link is opened by enhance.ts; refresh the list right before it shows.
  for (const trigger of document.querySelectorAll('[data-cmd-trigger]')) {
    trigger.addEventListener('click', () => {
      collectDemands();
      input.value = '';
      refresh();
    });
  }

  input.addEventListener('input', refresh);
  // A filled type=search field swallows the first Escape to clear itself; the palette closes on the first one.
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = visibleItems();
    if (items.length === 0) return;
    e.preventDefault();
    const at = items.indexOf(document.activeElement as HTMLAnchorElement);
    const next = e.key === 'ArrowDown' ? (at + 1) % items.length : (at <= 0 ? items.length : at) - 1;
    items[next]?.focus();
  });
  // Typing while an item is focused returns to the field.
  dialog.addEventListener('keydown', (e) => {
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && document.activeElement !== input) input.focus();
  });
  dialog.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a[href]')) dialog.close();
  });
}
