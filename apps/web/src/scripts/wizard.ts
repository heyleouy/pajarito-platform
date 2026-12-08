/**
 * New-demand wizard: guides the same form step by step. Every step stays visible and editable,
 * so the form can be filled in any order; the wizard marks the current step, fills the progress
 * bar and moves between steps. Without JavaScript the plain form works unchanged.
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

  // Start on the step of the first server-side error.
  const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  let current = Number(invalid?.closest<HTMLElement>('[data-step]')?.dataset.step ?? steps[0] ?? 1);

  const mark = (step: number) => {
    current = step;
    for (const s of sections) s.toggleAttribute('data-current', Number(s.dataset.step) === step);
    dots.forEach((d, i) => d.toggleAttribute('data-done', i < step));
    if (back) back.hidden = step === steps[0];
    if (next) next.hidden = step === last;
  };

  const go = (delta: number) => {
    const step = steps[steps.indexOf(current) + delta];
    if (step === undefined) return;
    mark(step);
    const section = form.querySelector<HTMLElement>(`.pj-form-section[data-step="${step}"]`);
    section?.querySelector<HTMLElement>(':is(input:not([type=hidden]), select, textarea)')?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  next?.addEventListener('click', () => go(1));
  back?.addEventListener('click', () => go(-1));
  // Working in any step makes it the current one.
  form.addEventListener('focusin', (e) => {
    const step = (e.target as HTMLElement).closest<HTMLElement>('.pj-form-section[data-step]')?.dataset.step;
    if (step) mark(Number(step));
  });
  // Enter inside a field advances instead of submitting early; the last step submits.
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || current === last) return;
    if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'BUTTON') return;
    e.preventDefault();
    go(1);
  });

  form.setAttribute('data-wizard-active', '');
  mark(current);
}
