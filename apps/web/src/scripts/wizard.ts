/**
 * New-demand wizard: shows the same form one step at a time. Without JavaScript every
 * step is visible and the single submit button posts the whole form, so nothing here is required.
 */
const wizardForm = document.querySelector<HTMLFormElement>('form[data-wizard]');

if (wizardForm) {
  const form = wizardForm;
  const sections = [...form.querySelectorAll<HTMLElement>('.pj-form-section[data-step]')];
  const steps = [...new Set(sections.map((s) => Number(s.dataset.step)))].sort((a, b) => a - b);
  const last = steps[steps.length - 1] ?? 1;
  const dots = [...form.querySelectorAll<HTMLElement>('[data-wizard-progress] > span')];
  const back = form.querySelector<HTMLButtonElement>('[data-wizard-back]');
  const next = form.querySelector<HTMLButtonElement>('[data-wizard-next]');
  const submit = form.querySelector<HTMLElement>('[data-wizard-submit]');

  // Start on the step of the first server-side error, so the message is not hidden.
  const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  let current = Number(invalid?.closest<HTMLElement>('[data-step]')?.dataset.step ?? steps[0] ?? 1);

  const show = (step: number, focus: boolean) => {
    current = step;
    for (const s of sections) s.hidden = Number(s.dataset.step) !== step;
    dots.forEach((d, i) => d.toggleAttribute('data-done', i < step));
    if (back) back.hidden = step === steps[0];
    if (next) next.hidden = step === last;
    if (submit) submit.hidden = step !== last;
    if (focus) {
      form.querySelector<HTMLElement>(`.pj-form-section[data-step="${step}"] :is(input:not([type=hidden]), select, textarea)`)?.focus({ preventScroll: true });
      form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };

  const go = (delta: number) => {
    const i = steps.indexOf(current) + delta;
    const step = steps[i];
    if (step !== undefined) show(step, true);
  };

  next?.addEventListener('click', () => go(1));
  back?.addEventListener('click', () => go(-1));
  // Enter inside a field advances instead of submitting early; the last step submits.
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || current === last) return;
    if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'BUTTON') return;
    e.preventDefault();
    go(1);
  });

  form.setAttribute('data-wizard-active', '');
  show(current, false);
}
