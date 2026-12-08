/**
 * Discover enhancements:
 * - ≥768px: clicking a row opens its summary in a drawer that slides in from the right
 *   (server-rendered fragment). ≥1280px the same dialog docks beside the feed instead of covering it,
 *   and the first row opens by default. The URL keeps ?selected= so the state is shareable; closing
 *   the panel (×, Esc or backdrop for the modal drawer) removes it. Without JS, or on phones, rows link
 *   to the full demand page.
 * - Custom date range inputs only show when "custom" period is chosen.
 */
const explore = document.querySelector<HTMLElement>('[data-explore]');
const drawer = document.querySelector<HTMLDialogElement>('[data-demand-drawer]');
const body = drawer?.querySelector<HTMLElement>('[data-drawer-body]');
const wide = window.matchMedia('(min-width: 768px)');
const dockable = window.matchMedia('(min-width: 1280px)');
let returnFocusTo: HTMLElement | null = null;
let ignoreClose = false;
let request = 0;

function markCurrent(id: string | null) {
  for (const card of document.querySelectorAll('.pj-demand[aria-current]')) card.removeAttribute('aria-current');
  if (id) document.querySelector(`[data-demand-id="${CSS.escape(id)}"]`)?.setAttribute('aria-current', 'true');
}

function setSelected(id: string | null) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('selected', id);
  else url.searchParams.delete('selected');
  history.replaceState(null, '', url);
  markCurrent(id);
}

/** Docked (non-modal) beside the feed on wide screens, a modal drawer otherwise. */
function present() {
  if (!drawer || drawer.open) return;
  if (dockable.matches) drawer.show();
  else drawer.showModal();
}

async function open(id: string, opts: { link?: HTMLAnchorElement; silent?: boolean } = {}) {
  if (!drawer || !body) return;
  const mine = ++request;
  returnFocusTo = opts.link ?? null;
  body.setAttribute('aria-busy', 'true');
  present();
  // Showing a docked panel moves focus into it; keep it on the feed row or leave the page where it was.
  if (dockable.matches) {
    if (opts.link) opts.link.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  }
  try {
    const res = await fetch(`/app/demands/${id}?fragment=1`, { headers: { accept: 'text/html' }, credentials: 'same-origin' });
    if (!res.ok) throw new Error(String(res.status));
    const html = await res.text();
    if (mine !== request) return;
    body.innerHTML = html;
    body.scrollTop = 0;
    if (opts.silent) markCurrent(id);
    else setSelected(id);
  } catch {
    if (mine !== request) return;
    if (opts.silent) {
      ignoreClose = true;
      drawer.close();
    } else location.href = `/app/demands/${id}`;
  } finally {
    if (mine === request) body.removeAttribute('aria-busy');
  }
}

document.querySelector('[data-results]')?.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-demand-link]');
  const me = e as MouseEvent;
  if (!link || !wide.matches || me.metaKey || me.ctrlKey || me.shiftKey || me.button !== 0) return;
  const id = link.closest<HTMLElement>('[data-demand-id]')?.dataset.demandId;
  if (!id) return;
  e.preventDefault();
  void open(id, { link });
});

if (explore && drawer) {
  const sync = () => {
    explore.toggleAttribute('data-docked', dockable.matches);
  };
  sync();
  dockable.addEventListener('change', () => {
    sync();
    if (!drawer.open) return;
    // Same dialog, other presentation: close it quietly and show it again.
    ignoreClose = true;
    drawer.close();
    present();
  });
}

if (drawer) {
  drawer.addEventListener('close', () => {
    if (ignoreClose) {
      ignoreClose = false;
      return;
    }
    request++;
    setSelected(null);
    returnFocusTo?.focus();
    returnFocusTo = null;
  });
  // Clicking the backdrop (the dialog element itself, outside its content) closes it.
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) drawer.close();
  });
  // A docked dialog is non-modal, so Esc does not close it natively.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !drawer.open || !dockable.matches || e.defaultPrevented) return;
    if (document.querySelector('dialog:modal, details[data-menu][open]')) return;
    drawer.close();
  });
  // Server-rendered selection (?selected=…): show it as an open panel on wide screens.
  if (drawer.hasAttribute('data-open-on-load')) {
    if (wide.matches) present();
    else location.replace(`/app/demands/${new URL(location.href).searchParams.get('selected')}`);
  } else if (dockable.matches) {
    // Like the concept, the docked panel opens on the first row instead of showing an empty frame.
    const first = document.querySelector<HTMLElement>('[data-results] [data-demand-id]')?.dataset.demandId;
    if (first) void open(first, { silent: true });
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
