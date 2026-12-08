/**
 * Keyboard shortcuts (progressive enhancement). Cmd/Ctrl+K focuses the search field on Discover
 * and otherwise opens Discover; "/" focuses search when no field has focus. Links work without JS.
 */
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

document.addEventListener('keydown', (e) => {
  const search = document.querySelector<HTMLInputElement>('input#q');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (search) {
      search.focus();
      search.select();
    } else location.assign('/app/discover');
  } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && search) {
    e.preventDefault();
    search.focus();
  }
});
