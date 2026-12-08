/**
 * Discover enhancements:
 * - ≥768px: clicking a card opens its summary in a drawer that slides in from the right
 *   (server-rendered fragment). The URL keeps ?selected= so the state is shareable; closing
 *   the drawer (×, Esc or backdrop) removes it. Without JS, or on phones, cards link to the
 *   full demand page.
 * - Custom date range inputs only show when "custom" period is chosen.
 */
const drawer = document.querySelector<HTMLDialogElement>('[data-demand-drawer]');
const body = drawer?.querySelector<HTMLElement>('[data-drawer-body]');
const wide = window.matchMedia('(min-width: 768px)');
let returnFocusTo: HTMLElement | null = null;

function setSelected(id: string | null) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('selected', id);
  else url.searchParams.delete('selected');
  history.replaceState(null, '', url);
  for (const card of document.querySelectorAll('.pj-demand[aria-current]')) card.removeAttribute('aria-current');
  if (id) document.querySelector(`[data-demand-id="${CSS.escape(id)}"]`)?.setAttribute('aria-current', 'true');
}

async function open(link: HTMLAnchorElement, id: string) {
  if (!drawer || !body) return;
  returnFocusTo = link;
  body.setAttribute('aria-busy', 'true');
  if (!drawer.open) drawer.showModal();
  try {
    const res = await fetch(`/app/demands/${id}?fragment=1`, { headers: { accept: 'text/html' }, credentials: 'same-origin' });
    if (!res.ok) throw new Error(String(res.status));
    body.innerHTML = await res.text();
    body.scrollTop = 0;
    setSelected(id);
  } catch {
    location.href = link.href;
  } finally {
    body.removeAttribute('aria-busy');
  }
}

document.querySelector('[data-results]')?.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-demand-link]');
  const me = e as MouseEvent;
  if (!link || !wide.matches || me.metaKey || me.ctrlKey || me.shiftKey || me.button !== 0) return;
  const id = link.closest<HTMLElement>('[data-demand-id]')?.dataset.demandId;
  if (!id) return;
  e.preventDefault();
  void open(link, id);
});

if (drawer) {
  drawer.addEventListener('close', () => {
    setSelected(null);
    returnFocusTo?.focus();
    returnFocusTo = null;
  });
  // Clicking the backdrop (the dialog element itself, outside its content) closes it.
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) drawer.close();
  });
  // Server-rendered selection (?selected=…): show it as an open drawer on wide screens.
  if (drawer.hasAttribute('data-open-on-load')) {
    if (wide.matches) drawer.showModal();
    else location.replace(`/app/demands/${new URL(location.href).searchParams.get('selected')}`);
  }
}

for (const form of document.querySelectorAll<HTMLFormElement>('[data-filter-form]')) {
  const range = form.querySelector<HTMLElement>('[data-custom-range]');
  const sync = () => {
    const period = form.querySelector<HTMLInputElement>('input[name=period]:checked')?.value ?? 'any';
    if (range) range.hidden = period !== 'custom';
  };
  form.addEventListener('change', sync);
  sync();
}

// Quiet Data: density toggle (compact / comfortable), remembered in this browser only.
const densityToggle = document.querySelector<HTMLElement>('[data-density-toggle]');
const resultsList = document.querySelector<HTMLElement>('[data-results]');
if (densityToggle && resultsList) {
  const apply = (value: string) => {
    resultsList.dataset.density = value;
    for (const b of densityToggle.querySelectorAll<HTMLButtonElement>('[data-density]')) b.setAttribute('aria-checked', String(b.dataset.density === value));
  };
  densityToggle.hidden = false;
  apply(localStorage.getItem('pj-density') === 'comfortable' ? 'comfortable' : 'compact');
  densityToggle.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-density]');
    if (!b) return;
    localStorage.setItem('pj-density', b.dataset.density!);
    apply(b.dataset.density!);
  });
}

// Quiet Data: J / K (or arrows) move between rows, Enter opens, Esc closes the inspector.
document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  if (e.metaKey || e.ctrlKey || e.altKey || target.closest('input, textarea, select, dialog[open]:not([data-demand-drawer])')) return;
  if (e.key === 'Escape') {
    if (drawer?.open) drawer.close();
    return;
  }
  const dir = e.key === 'j' || e.key === 'ArrowDown' ? 1 : e.key === 'k' || e.key === 'ArrowUp' ? -1 : 0;
  if (!dir || drawer?.open) return;
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-results] a[data-demand-link]')];
  if (!links.length) return;
  const i = links.findIndex((l) => l === document.activeElement);
  if (i < 0 && e.key.startsWith('Arrow')) return; // keep native scrolling unless a row already has focus
  const next = links[Math.max(0, Math.min(links.length - 1, i + dir))];
  e.preventDefault();
  next?.focus();
});
