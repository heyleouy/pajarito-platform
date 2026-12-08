/**
 * Discover enhancements:
 * - ≥768px: clicking a row opens its summary in a drawer that slides in from the right
 *   (server-rendered fragment). ≥1280px the drawer is a persistent, non-modal inspector pane next
 *   to the list (the Quiet Data layout); below that it is a modal drawer. The URL keeps ?selected=
 *   so the state is shareable; closing it (×, Esc or backdrop) removes it. Without JS, or on
 *   phones, rows link to the full demand page.
 * - ArrowUp / ArrowDown move focus between rows.
 * - Custom date range inputs only show when "custom" period is chosen.
 */
const drawer = document.querySelector<HTMLDialogElement>('[data-demand-drawer]');
const body = drawer?.querySelector<HTMLElement>('[data-drawer-body]');
const wide = window.matchMedia('(min-width: 768px)');
const pane = window.matchMedia('(min-width: 1280px)');

/** Inspector pane (non-modal) on large screens, modal drawer otherwise. */
function present() {
  if (!drawer || drawer.open) return;
  if (pane.matches) drawer.show();
  else drawer.showModal();
}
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
  present();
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
    if (e.target === drawer && drawer.matches(':modal')) drawer.close();
  });
  // A non-modal dialog does not close itself on Escape.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.open && !drawer.matches(':modal') && !document.querySelector('dialog:modal')) drawer.close();
  });
  // Server-rendered selection (?selected=…): show it as an open drawer on wide screens.
  if (drawer.hasAttribute('data-open-on-load')) {
    if (wide.matches) present();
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

// Keyboard row navigation: ArrowDown / ArrowUp move between row links.
document.querySelector('[data-results]')?.addEventListener('keydown', (e) => {
  const key = (e as KeyboardEvent).key;
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-results] a[data-demand-link]')];
  const i = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (i < 0) return;
  const next = links[i + (key === 'ArrowDown' ? 1 : -1)];
  if (next) {
    e.preventDefault();
    next.focus();
  }
});
