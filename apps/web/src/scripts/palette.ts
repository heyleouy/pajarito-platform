/**
 * Command palette (⌘K / Ctrl+K). Progressive enhancement: the trigger button ships `hidden` and is
 * revealed here, so without JavaScript nothing changes. Entries are the sidebar's own links, so the
 * palette can only ever go to routes the viewer already has in the navigation.
 */
const dialog = document.querySelector<HTMLDialogElement>('[data-palette]');
const input = dialog?.querySelector<HTMLInputElement>('.pj-palette__input');
const list = dialog?.querySelector<HTMLUListElement>('.pj-palette__list');
const empty = dialog?.querySelector<HTMLElement>('.pj-palette__empty');
const triggers = document.querySelectorAll<HTMLElement>('[data-palette-open]');

interface Entry {
  label: string;
  href: string;
}

function collect(): Entry[] {
  const seen = new Set<string>();
  const entries: Entry[] = [];
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.pj-sidebar .pj-nav a[href], .pj-nav-views a[href], .pj-btn--publish[href]')) {
    const label = a.querySelector('.pj-nav__label')?.textContent?.trim() || a.textContent?.trim() || '';
    const href = a.getAttribute('href') ?? '';
    if (!label || !href || seen.has(href)) continue;
    seen.add(href);
    entries.push({ label, href });
  }
  return entries;
}

if (dialog && input && list && empty) {
  const entries = collect();
  let active = 0;

  const rows = () => [...list.querySelectorAll<HTMLLIElement>('li')];
  const highlight = (i: number) => {
    const items = rows();
    if (items.length === 0) return;
    active = (i + items.length) % items.length;
    items.forEach((li, n) => li.setAttribute('aria-selected', String(n === active)));
    items[active]?.scrollIntoView({ block: 'nearest' });
  };
  const render = (q: string) => {
    const needle = q.trim().toLocaleLowerCase();
    const shown = entries.filter((e) => !needle || e.label.toLocaleLowerCase().includes(needle));
    list.replaceChildren(
      ...shown.map((e) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        const a = document.createElement('a');
        a.href = e.href;
        a.textContent = e.label;
        li.append(a);
        return li;
      }),
    );
    empty.hidden = shown.length > 0;
    highlight(0);
  };
  const open = () => {
    if (dialog.open) return;
    input.value = '';
    render('');
    dialog.showModal();
    input.focus();
  };

  for (const t of triggers) {
    t.hidden = false;
    t.addEventListener('click', open);
  }
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    }
  });
  input.addEventListener('input', () => render(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlight(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlight(active - 1);
    } else if (e.key === 'Enter') {
      const href = rows()[active]?.querySelector('a')?.getAttribute('href');
      if (href) {
        e.preventDefault();
        location.assign(href);
      }
    }
  });
  list.addEventListener('mousemove', (e) => {
    const li = (e.target as HTMLElement).closest('li');
    if (li) highlight(rows().indexOf(li as HTMLLIElement));
  });
}
