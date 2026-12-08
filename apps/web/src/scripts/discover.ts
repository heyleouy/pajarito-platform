/**
 * Discover enhancements:
 * - ≥1100px: the demand preview is a persistent inspector beside the table (a non-modal dialog placed in the
 *   page grid). The first result is selected on load, as in the Fluid Command concept.
 * - 768–1099px: clicking a row opens the same preview as a modal drawer that slides in from the right.
 *   The preview is a server-rendered fragment. The URL keeps ?selected= so the state is shareable; closing
 *   it (×, Esc or backdrop) removes it. Without JS, or on phones, rows link to the full demand page.
 * - Custom date range inputs only show when "custom" period is chosen.
 */
const drawer = document.querySelector<HTMLDialogElement>('[data-demand-drawer]');
const body = drawer?.querySelector<HTMLElement>('[data-drawer-body]');
const wide = window.matchMedia('(min-width: 768px)');
const inline = window.matchMedia('(min-width: 1100px)');
let returnFocusTo: HTMLElement | null = null;

function setSelected(id: string | null) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('selected', id);
  else url.searchParams.delete('selected');
  history.replaceState(null, '', url);
  for (const card of document.querySelectorAll('.pj-demand[aria-current]')) card.removeAttribute('aria-current');
  if (id) document.querySelector(`[data-demand-id="${CSS.escape(id)}"]`)?.setAttribute('aria-current', 'true');
}

function present() {
  if (!drawer || drawer.open) return;
  if (inline.matches) drawer.show();
  else drawer.showModal();
}

async function open(link: HTMLAnchorElement, id: string, quiet = false) {
  if (!drawer || !body) return;
  returnFocusTo = quiet ? null : link;
  body.setAttribute('aria-busy', 'true');
  present();
  if (quiet) (document.activeElement as HTMLElement | null)?.blur();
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
  // A non-modal dialog ignores Esc, so close it by hand.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.open && !drawer.matches(':modal')) drawer.close();
  });
  // Server-rendered selection (?selected=…): show it as an open preview on wide screens.
  if (drawer.hasAttribute('data-open-on-load')) {
    if (wide.matches) {
      present();
      if (inline.matches) (document.activeElement as HTMLElement | null)?.blur();
    } else location.replace(`/app/demands/${new URL(location.href).searchParams.get('selected')}`);
  } else if (inline.matches) {
    // Nothing selected yet: preview the first result.
    const first = document.querySelector<HTMLAnchorElement>('[data-results] a[data-demand-link]');
    const id = first?.closest<HTMLElement>('[data-demand-id]')?.dataset.demandId;
    if (first && id) void open(first, id, true);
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
