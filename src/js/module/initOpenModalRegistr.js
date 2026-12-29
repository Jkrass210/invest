let isInitialized = false;

const SELECTOR = {
  trigger: '.js-open-modal[data-modal="entr-registr"]',
  registr: '.js-open-modal-registr',
  window: '.js-entr-registr-window',
  button: '.js-entr-registr-window-btn',
};

const TAB = {
  login: 0,
  registration: 1,
};

function getTabButton(trigger, index) {
  if (!(trigger instanceof Element) || !trigger.matches(SELECTOR.trigger)) return null;

  const modal = document.getElementById('entr-registr');
  if (!(modal instanceof HTMLElement)) return null;

  const root = modal.querySelector(SELECTOR.window);
  if (!(root instanceof HTMLElement)) return null;

  const button = root.querySelectorAll(SELECTOR.button)[index];
  if (!(button instanceof HTMLButtonElement)) return null;

  return button;
}

export function initOpenModalRegistr() {
  if (isInitialized) return;
  isInitialized = true;

  // Делегирование: кнопки и модалка ищутся в момент клика,
  // поэтому разметка, появившаяся после AJAX, тоже обрабатывается.
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const trigger = event.target.closest(SELECTOR.trigger);
    if (!(trigger instanceof Element)) return;

    const index = trigger.matches(SELECTOR.registr)
      ? TAB.registration
      : TAB.login;
    const button = getTabButton(trigger, index);
    if (!button) return;

    button.click();
  });
}
