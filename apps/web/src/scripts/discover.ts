/**
 * Discover enhancements (all optional; without JS the rows link to the full demand page):
 * - ≥1024px the selected demand is inspected in a docked panel beside the list (the first result is
 *   selected on load); a row click or ↑/↓ + Enter swaps it. 768–1023px it opens in a right drawer, on
 *   phones in a bottom sheet. The URL keeps ?selected= for explicit picks so the state is shareable.
 * - ↑/↓ move between rows while focus is in the list (Enter inspects, like a click).
 * - Compact / comfortable density toggle, remembered in localStorage.
 * - Custom date range inputs only show when "custom" period is chosen.
 */
const drawer = document.querySelector<HTMLDialogElement>('[data-demand-drawer]');
const body = drawer?.querySelector<HTMLElement>('[data-drawer-body]');
const results = document.querySelector<HTMLElement>('[data-results]');
const docked = window.matchMedia('(min-width: 1024px)');
let returnFocusTo: HTMLElement | null = null;
let requestId = 0;

const rowLinks = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-results] a[data-demand-link]')];
const idOf = (link: Element) => link.closest<HTMLElement>('[data-demand-id]')?.dataset.demandId ?? null;

function mark(id: string | null) {
  for (const card of document.querySelectorAll('.pj-demand[aria-current]')) card.removeAttribute('aria-current');
  if (id) document.querySelector(`[data-demand-id="${CSS.escape(id)}"]`)?.setAttribute('aria-current', 'true');
}

function setSelected(id: string | null) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('selected', id);
  else url.searchParams.delete('selected');
  history.replaceState(null, '', url);
  mark(id);
}

/** Fetches the server-rendered summary for one demand into the inspector. */
async function load(id: string, fallbackHref: string, remember: boolean) {
  if (!drawer || !body) return;
  const mine = ++requestId;
  body.setAttribute('aria-busy', 'true');
  try {
    const res = await fetch(`/app/demands/${id}?fragment=1`, { headers: { accept: 'text/html' }, credentials: 'same-origin' });
    if (!res.ok) throw new Error(String(res.status));
    const html = await res.text();
    if (mine !== requestId) return;
    body.innerHTML = html;
    body.scrollTop = 0;
    if (remember) setSelected(id);
    else mark(id);
  } catch {
    if (mine === requestId) location.href = fallbackHref;
  } finally {
    if (mine === requestId) body.removeAttribute('aria-busy');
  }
}

function inspect(link: HTMLAnchorElement, remember = true) {
  const id = idOf(link);
  if (!drawer || !id) return;
  if (!drawer.open) {
    returnFocusTo = link;
    if (docked.matches) drawer.show();
    else drawer.showModal();
  }
  void load(id, link.href, remember);
}

results?.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-demand-link]');
  const me = e as MouseEvent;
  if (!link || me.metaKey || me.ctrlKey || me.shiftKey || me.button !== 0) return;
  e.preventDefault();
  inspect(link);
});

// ↑/↓ between rows while focus is in the list.
let pending = 0;
results?.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const links = rowLinks();
  const at = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (at < 0) return;
  const next = links[e.key === 'ArrowDown' ? Math.min(at + 1, links.length - 1) : Math.max(at - 1, 0)];
  if (!next) return;
  e.preventDefault();
  next.focus();
  next.scrollIntoView({ block: 'nearest' });
  if (docked.matches) {
    window.clearTimeout(pending);
    pending = window.setTimeout(() => inspect(next, false), 120);
  }
});

if (drawer) {
  drawer.addEventListener('close', () => {
    setSelected(null);
    returnFocusTo?.focus();
    returnFocusTo = null;
  });
  // Clicking the backdrop (the dialog element itself, outside its content) closes a modal drawer.
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) drawer.close();
  });
  // Crossing the breakpoint swaps docked and modal presentation.
  docked.addEventListener('change', () => {
    if (!drawer.open) return;
    const id = new URL(location.href).searchParams.get('selected') ?? document.querySelector<HTMLElement>('.pj-demand[aria-current]')?.dataset.demandId ?? null;
    drawer.close();
    const link = id ? document.querySelector<HTMLAnchorElement>(`[data-demand-id="${CSS.escape(id)}"] a[data-demand-link]`) : null;
    if (link) inspect(link);
  });
  const first = rowLinks()[0];
  if (drawer.hasAttribute('data-open-on-load')) {
    // Server-rendered selection (?selected=…).
    if (docked.matches) drawer.show();
    else drawer.showModal();
  } else if (docked.matches && first) {
    // Docked: start with the first result inspected.
    inspect(first, false);
    returnFocusTo = null;
  }
}

// Density toggle.
const density = document.querySelector<HTMLElement>('[data-density-toggle]');
if (density && results) {
  density.hidden = false;
  const apply = (mode: string) => {
    results.classList.toggle('pj-demand-list--comfortable', mode === 'comfortable');
    for (const b of density.querySelectorAll<HTMLButtonElement>('[data-density]')) b.setAttribute('aria-pressed', String(b.dataset.density === mode));
  };
  apply(localStorage.getItem('pj-density') === 'comfortable' ? 'comfortable' : 'compact');
  density.addEventListener('click', (e) => {
    const mode = (e.target as HTMLElement).closest<HTMLElement>('[data-density]')?.dataset.density;
    if (!mode) return;
    localStorage.setItem('pj-density', mode);
    apply(mode);
  });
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
