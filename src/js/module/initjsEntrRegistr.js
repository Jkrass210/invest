let isInitialized = false;

const SELECTOR = {
  root: '.js-entr-registr-window',
  title: '.js-entr-registr-window-title',
  button: '.js-entr-registr-window-btn',
  form: '.js-entr-registr-window-form',
};

const CLASS = {
  active: 'active',
};

const prepared = new WeakSet();

function buttonTitle(button) {
  const value = button.getAttribute('data-title');
  if (value === null) return '';

  return value.trim();
}

function getParts(root) {
  if (!(root instanceof HTMLElement) || !root.matches(SELECTOR.root)) return null;

  const title = root.querySelector(SELECTOR.title);
  if (!(title instanceof HTMLElement)) return null;

  const buttons = Array.from(root.querySelectorAll(SELECTOR.button));
  const forms = Array.from(root.querySelectorAll(SELECTOR.form));

  if (!buttons.length || buttons.length !== forms.length) return null;
  if (!buttons.every((button) => button instanceof HTMLButtonElement)) return null;
  if (!forms.every((form) => form instanceof HTMLElement)) return null;

  return { root, title, buttons, forms };
}

function show(parts, index) {
  const button = parts.buttons[index];
  const form = parts.forms[index];
  if (!(button instanceof HTMLButtonElement) || !(form instanceof HTMLElement)) return false;

  const title = buttonTitle(button);
  if (!title) return false;

  if (button.type !== 'button') button.type = 'button';

  parts.buttons.forEach((item, itemIndex) => {
    const isActive = itemIndex === index;
    item.classList.toggle(CLASS.active, isActive);
    item.setAttribute('aria-pressed', String(isActive));
  });

  parts.forms.forEach((item, itemIndex) => {
    item.classList.toggle(CLASS.active, itemIndex === index);
  });

  parts.title.textContent = title;
  return true;
}

function activeIndex(parts) {
  return parts.buttons.findIndex((button, index) => {
    return button.classList.contains(CLASS.active)
      && parts.forms[index].classList.contains(CLASS.active);
  });
}

function ensureWindow(root) {
  const parts = getParts(root);
  if (!parts) return;

  let index = 0;

  if (prepared.has(root)) {
    const current = activeIndex(parts);
    if (current >= 0) index = current;
  }

  if (!show(parts, index)) return;

  prepared.add(root);
}

function collectWindows(node, bucket) {
  if (!(node instanceof Element)) return;

  if (node.matches(SELECTOR.root)) bucket.add(node);

  node.querySelectorAll(SELECTOR.root).forEach((root) => {
    if (root instanceof HTMLElement) bucket.add(root);
  });

  const parent = node.closest(SELECTOR.root);
  if (parent instanceof HTMLElement) bucket.add(parent);
}

function watchWindows() {
  if (!('MutationObserver' in window)) return;

  const observer = new MutationObserver((mutations) => {
    const roots = new Set();

    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        collectWindows(node, roots);
      });
    });

    roots.forEach((root) => {
      if (root instanceof HTMLElement) ensureWindow(root);
    });
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function onClick(event) {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(SELECTOR.button);
  if (!(button instanceof HTMLButtonElement)) return;

  const root = button.closest(SELECTOR.root);
  if (!(root instanceof HTMLElement)) return;

  const parts = getParts(root);
  if (!parts) return;

  const index = parts.buttons.indexOf(button);
  if (index < 0) return;
  if (!show(parts, index)) return;

  prepared.add(root);
}

export function initEntrRegistr() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onClick);
  document.querySelectorAll(SELECTOR.root).forEach(ensureWindow);
  watchWindows();
}
