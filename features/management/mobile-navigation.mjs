// Reuse the same authorized navigation on desktop and in the mobile drawer.
export function installManagementNavigation() {
  const drawer = document.getElementById('management-sidebar');
  const toggle = document.getElementById('management-menu-toggle');
  const closeButton = document.getElementById('management-menu-close');
  const backdrop = document.getElementById('management-menu-backdrop');
  const title = document.getElementById('management-current-section');
  const mobile = matchMedia('(max-width: 800px)');
  let opened = false;

  function setOpen(value, returnFocus = false) {
    opened = mobile.matches && value;
    drawer.hidden = mobile.matches && !opened;
    backdrop.hidden = !opened;
    toggle.setAttribute('aria-expanded', String(opened));
    document.body.classList.toggle('management-menu-open', opened);
    if (opened) {
      // The site menu and the management sections are separate drawers.
      document.dispatchEvent(new Event('hamsafar-management-menu-open'));
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
      drawer.setAttribute('aria-label', 'بخش‌های مدیریت همسفر');
      closeButton.focus();
    } else {
      drawer.removeAttribute('role');
      drawer.removeAttribute('aria-modal');
      drawer.removeAttribute('aria-label');
      if (returnFocus && mobile.matches) toggle.focus();
    }
  }

  toggle.addEventListener('click', () => setOpen(!opened));
  closeButton.addEventListener('click', () => setOpen(false, true));
  backdrop.addEventListener('click', () => setOpen(false, true));
  drawer.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false, true);
  });
  document.addEventListener('keydown', (event) => {
    if (!opened) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false, true);
    }
    if (event.key === 'Tab') {
      const controls = [...drawer.querySelectorAll('button:not(:disabled), a[href]')];
      const first = controls[0],
        last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  mobile.addEventListener('change', () => setOpen(false));
  document.addEventListener('hamsafar-menu-open', () => setOpen(false));
  setOpen(false);

  return {
    activate(label) {
      title.textContent = label;
      setOpen(false);
    },
  };
}
