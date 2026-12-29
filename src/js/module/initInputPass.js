let isInitialized = false;

const SELECTOR = {
  root: '.js-input-password',
  button: '.js-input-password-btn',
};

function getControl(node) {
  if (!(node instanceof Element)) return null;

  const button = node.closest(SELECTOR.button);
  if (!(button instanceof HTMLElement)) return null;

  const root = button.closest(SELECTOR.root);
  if (!(root instanceof HTMLElement)) return null;

  const input = root.querySelector('input');
  if (!(input instanceof HTMLInputElement)) return null;
  if (input.type !== 'password' && input.type !== 'text') return null;

  return { button, input };
}

function syncButton(button, input) {
  if (button instanceof HTMLButtonElement && button.type !== 'button') {
    button.type = 'button';
  }

  const isVisible = input.type === 'text';
  button.setAttribute('aria-pressed', String(isVisible));
  button.setAttribute('aria-label', isVisible ? 'Скрыть пароль' : 'Показать пароль');
}

export function initInputPass() {
  if (isInitialized) return;
  isInitialized = true;

  document.querySelectorAll(SELECTOR.button).forEach((button) => {
    const control = getControl(button);
    if (!control) return;

    syncButton(control.button, control.input);
  });

  // Делегирование: поля, которые появятся после AJAX, обрабатываются в момент клика,
  // когда обёртка, кнопка и инпут уже есть в документе.
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const control = getControl(event.target);
    if (!control) return;

    event.preventDefault();

    control.input.type = control.input.type === 'password' ? 'text' : 'password';
    syncButton(control.button, control.input);
  });
}
