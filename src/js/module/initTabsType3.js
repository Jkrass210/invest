const SELECTOR = {
  root: '.js-tabs-type-3',
  button: '.js-tabs-type-3-btn',
  list: '.js-tabs-type-3-list',
};

const CLASS = {
  active: 'active',
};

const ALL = 'all';

let isInitialized = false;

function applyTab(root, value) {
  root.querySelectorAll(SELECTOR.button).forEach((button) => {
    const isActive = button.getAttribute('param-tab') === value;
    button.classList.toggle(CLASS.active, isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  root.querySelectorAll(SELECTOR.list).forEach((list) => {
    Array.from(list.children).forEach((item) => {
      if (!(item instanceof HTMLElement) || !item.hasAttribute('param-tab')) return;

      const isActive = value === ALL || item.getAttribute('param-tab') === value;
      item.classList.toggle(CLASS.active, isActive);
    });
  });
}

export function initTabsType3() {
  if (isInitialized) return;
  isInitialized = true;

  document.querySelectorAll(SELECTOR.root).forEach((root) => {
    applyTab(root, ALL);
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const button = event.target.closest(SELECTOR.button);
    if (!(button instanceof HTMLElement)) return;

    const root = button.closest(SELECTOR.root);
    if (!(root instanceof HTMLElement)) return;

    const value = button.getAttribute('param-tab');
    if (value === null) return;

    applyTab(root, value);
  });
}
