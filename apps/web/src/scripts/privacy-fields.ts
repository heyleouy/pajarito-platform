/** Live privacy hints and character counters for [data-privacy-field]. Advisory only. */
import { privacyFindings } from '@pajarito/domain/privacy';

for (const field of document.querySelectorAll<HTMLElement>('[data-privacy-field]')) {
  const input = field.querySelector<HTMLTextAreaElement>('[data-privacy-input]');
  const out = field.querySelector<HTMLElement>('[data-privacy-warnings]');
  const counter = field.querySelector<HTMLElement>('[data-char-count]');
  const icon = field.querySelector<HTMLTemplateElement>('[data-warning-icon]');
  if (!input || !out) continue;
  let last = '';
  const render = () => {
    if (counter) counter.textContent = `${input.value.length}/${input.maxLength}`;
    const findings = privacyFindings(input.value);
    const blocking = findings.some((f) => f.blocking);
    const name = findings.some((f) => f.kind === 'possible_name');
    const key = `${blocking}-${name}`;
    if (key === last) return;
    last = key;
    out.replaceChildren();
    const add = (msg: string, danger: boolean) => {
      const p = document.createElement('p');
      p.className = `pj-notice ${danger ? 'pj-notice--danger' : 'pj-notice--warning'}`;
      if (icon) p.append(icon.content.cloneNode(true));
      const span = document.createElement('span');
      span.textContent = msg;
      p.append(span);
      out.append(p);
    };
    if (blocking) add(out.dataset.msgBlocked ?? '', true);
    if (name) add(out.dataset.msgName ?? '', false);
    // Only flip validity on user edits; keep a server-side error until the text changes.
    if (blocking) input.setAttribute('aria-invalid', 'true');
    else if (input.value !== input.defaultValue) input.removeAttribute('aria-invalid');
  };
  input.addEventListener('input', render);
  render();
}
