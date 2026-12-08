/**
 * Global command palette. ⌘K / Ctrl K opens it; typing narrows the "go to" list and Enter in the field searches
 * demands. Arrow keys move through the visible destinations. Everything is a plain link or a GET form underneath.
 */
const palette = document.querySelector<HTMLDialogElement>('[data-palette]');
const input = palette?.querySelector<HTMLInputElement>('[data-palette-input]');
const items = [...(palette?.querySelectorAll<HTMLAnchorElement>('[data-palette-item]') ?? [])];
const empty = palette?.querySelector<HTMLElement>('[data-palette-empty]');

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const visible = () => items.filter((a) => !a.closest('li')?.hidden);

function filter() {
  const q = plain(input?.value ?? '').trim();
  for (const a of items) {
    const li = a.closest('li');
    if (li) li.hidden = q !== '' && !plain(a.textContent ?? '').includes(q);
  }
  if (empty) empty.hidden = visible().length > 0 || q === '';
}

if (palette && input) {
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.open) palette.close();
      else {
        palette.showModal();
        input.focus();
        input.select();
      }
    }
  });
  input.addEventListener('input', filter);
  palette.addEventListener('close', () => {
    input.value = '';
    filter();
  });
  palette.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const list = visible();
    if (list.length === 0) return;
    e.preventDefault();
    const at = list.indexOf(document.activeElement as HTMLAnchorElement);
    const next = e.key === 'ArrowDown' ? (at + 1) % list.length : (at <= 0 ? list.length : at) - 1;
    list[next]?.focus();
  });
}
