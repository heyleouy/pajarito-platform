/**
 * Discover enhancements:
 * - >=768px: clicking a row opens its summary (server-rendered fragment) in the demand drawer. From 1280px the
 *   drawer is non-modal and docked beside the list, and the first result opens on load unless the user closed
 *   it this session. Below 1280px it is a modal drawer that slides in. The URL keeps ?selected= so the state is
 *   shareable; closing (x, Esc or, when modal, the backdrop) removes it. Without JS, or on phones, rows link to
 *   the full demand page.
 * - Custom date range inputs only show when "custom" period is chosen.
 */
const drawer = document.querySelector<HTMLDialogElement>('[data-demand-drawer]');
const body = drawer?.querySelector<HTMLElement>('[data-drawer-body]');
const wide = window.matchMedia('(min-width: 768px)');
const docked = window.matchMedia('(min-width: 1280px)');
const DISMISSED = 'pj-discover-pane-dismissed';
let returnFocusTo: HTMLElement | null = null;

function setSelected(id: string | null) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('selected', id);
  else url.searchParams.delete('selected');
  history.replaceState(null, '', url);
  for (const card of document.querySelectorAll('.pj-demand[aria-current]')) card.removeAttribute('aria-current');
  if (id) document.querySelector(`[data-demand-id="${CSS.escape(id)}"]`)?.setAttribute('aria-current', 'true');
}

function present(dialog: HTMLDialogElement) {
  if (dialog.open) return;
  if (docked.matches) dialog.show();
  else dialog.showModal();
}

async function open(link: HTMLAnchorElement, id: string, focusBack = true) {
  if (!drawer || !body) return;
  returnFocusTo = focusBack ? link : null;
  body.setAttribute('aria-busy', 'true');
  present(drawer);
  try {
    const res = await fetch(`/app/demands/${id}?fragment=1`, { headers: { accept: 'text/html' }, credentials: 'same-origin' });
    if (!res.ok) throw new Error(String(res.status));
    body.innerHTML = await res.text();
    body.scrollTop = 0;
    setSelected(id);
    sessionStorage.removeItem(DISMISSED);
  } catch {
    if (focusBack) location.href = link.href;
    else drawer.close();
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
    sessionStorage.setItem(DISMISSED, '1');
    returnFocusTo?.focus();
    returnFocusTo = null;
  });
  // Modal only: clicking the backdrop (the dialog element itself, outside its content) closes it.
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer && drawer.matches(':modal')) drawer.close();
  });
  // A non-modal dialog has no native Esc; modal ones (including the filters sheet) close themselves.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && drawer.open && !drawer.matches(':modal') && !document.querySelector('dialog:modal')) drawer.close();
  });
  // Crossing the 1280px line swaps modal and docked presentation; reopen from the URL on the next visit.
  docked.addEventListener('change', () => drawer.open && drawer.close());
  if (drawer.hasAttribute('data-open-on-load')) {
    // Server-rendered selection (?selected=…): show it on wide screens, otherwise open the full page.
    if (wide.matches) present(drawer);
    else location.replace(`/app/demands/${new URL(location.href).searchParams.get('selected')}`);
  } else if (docked.matches && !sessionStorage.getItem(DISMISSED)) {
    // Docked layout reads as master-detail: preselect the first result.
    const first = document.querySelector<HTMLAnchorElement>('[data-results] a[data-demand-link]');
    const id = first?.closest<HTMLElement>('[data-demand-id]')?.dataset.demandId;
    if (first && id) void open(first, id, false);
  }
}

// The docked pane is as tall as the viewport below the filter bar.
const fbar = document.querySelector<HTMLElement>('[data-fbar]');
if (fbar) {
  const sync = () => document.documentElement.style.setProperty('--pj-fbar-h', `${fbar.offsetHeight + 1}px`);
  new ResizeObserver(sync).observe(fbar);
  sync();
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
