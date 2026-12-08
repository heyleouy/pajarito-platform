/**
 * Local draft autosave for the demand form. Stored only in this browser's localStorage;
 * cleared on publish/save. Restores only into an untouched (empty) create form.
 */
const form = document.querySelector<HTMLFormElement>('form[data-autosave]');
const PREFIX = 'pj:draft:';

if (form) {
  const key = PREFIX + form.dataset.autosave;
  const banner = form.querySelector<HTMLElement>('[data-autosave-restored]');
  const fields = () =>
    [...form.elements].filter(
      (el): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
        'name' in el && !!(el as HTMLInputElement).name && (el as HTMLInputElement).type !== 'hidden',
    );
  const isPristine = () =>
    fields().every((el) =>
      el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')
        ? el.checked === el.defaultChecked
        : el.value === ((el as HTMLInputElement).defaultValue ?? el.value),
    );

  const save = () => {
    const data: Record<string, string> = {};
    for (const el of fields()) {
      if (el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')) {
        if (el.checked) data[el.name] = el.value;
      } else data[el.name] = el.value;
    }
    try {
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
    } catch {
      /* storage full or disabled: autosave is best-effort */
    }
  };

  const restore = () => {
    let saved: { at: number; data: Record<string, string> } | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    } catch {
      saved = null;
    }
    if (!saved || Date.now() - saved.at > 7 * 864e5) return;
    const hasErrors = form.querySelector('[aria-invalid="true"]');
    if (hasErrors || !isPristine() || form.dataset.autosave?.startsWith('edit:')) return;
    for (const el of fields()) {
      const v = saved.data[el.name];
      if (v === undefined) continue;
      if (el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')) el.checked = el.value === v;
      else el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (banner) banner.hidden = false;
  };

  restore();
  let timer = 0;
  form.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(save, 400);
  });
  form.addEventListener('change', save);
  banner?.querySelector('[data-autosave-discard]')?.addEventListener('click', () => {
    localStorage.removeItem(key);
    form.reset();
    banner.hidden = true;
  });
}

// Final submit from the review step clears the stored draft.
for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-clear-autosave]')) {
  btn.addEventListener('click', () => {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  });
}
