/**
 * Quick search palette (Ctrl/Cmd+K). Optional: the trigger is a plain link to Discover and the
 * palette form submits a normal GET search, so nothing here is needed without JavaScript.
 * Typing filters the destination links; ArrowUp/ArrowDown move through the visible ones.
 */
const palette = document.getElementById('palette') as HTMLDialogElement | null;
const input = palette?.querySelector<HTMLInputElement>('[data-palette-input]');
const items = [...(palette?.querySelectorAll<HTMLLIElement>('[data-palette-list] li') ?? [])];

function visibleLinks(): HTMLAnchorElement[] {
  return items.filter((li) => !li.hidden).map((li) => li.querySelector<HTMLAnchorElement>('a')!);
}

document.addEventListener('keydown', (e) => {
  if (!palette || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
  e.preventDefault();
  if (palette.open) palette.close();
  else {
    palette.showModal();
    input?.focus();
  }
});

input?.addEventListener('input', () => {
  const q = input.value.trim().toLowerCase();
  for (const li of items) li.hidden = q !== '' && !(li.textContent ?? '').toLowerCase().includes(q);
});

palette?.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const links = visibleLinks();
  if (links.length === 0) return;
  e.preventDefault();
  const at = links.indexOf(document.activeElement as HTMLAnchorElement);
  const next = e.key === 'ArrowDown' ? (at + 1) % links.length : at <= 0 ? (at === 0 ? -1 : links.length - 1) : at - 1;
  (next === -1 ? input : links[next])?.focus();
});

palette?.addEventListener('close', () => {
  if (input) input.value = '';
  for (const li of items) li.hidden = false;
});
