import { initCustomScroll } from './scroll.js';

let isInitialized = false;

const SELECTOR = {
  root: '.js-drop-down-type-3',
  button: '.js-drop-down-type-3-btn',
  options: '.js-drop-down-type-3-opations',
  option: '.js-drop-down-type-3-option',
  text: '.text',
  tabRoot: '.js-tabs-type-3',
  tabButton: '.js-tabs-type-3-btn',
};

const CLASS = {
  active: 'active',
  selected: 'selected',
};

export function initDropDown3() {
  if (isInitialized) return;
  isInitialized = true;

  function getParts(node) {
    if (!(node instanceof Element)) return null;

    const root = node.closest(SELECTOR.root);
    if (!(root instanceof HTMLElement)) return null;

    const button = root.querySelector(SELECTOR.button);
    const options = root.querySelector(SELECTOR.options);
    const label = button ? button.querySelector(SELECTOR.text) : null;

    if (!(button instanceof HTMLButtonElement)) return null;
    if (!(options instanceof HTMLElement)) return null;
    if (!(label instanceof HTMLElement)) return null;

    return { root, button, options, label };
  }

  function syncSelected(parts) {
    const dataValue = parts.button.getAttribute('data-value');
    const paramTab = parts.button.getAttribute('param-tab');

    parts.options.querySelectorAll(SELECTOR.option).forEach((option) => {
      const optionData = option.getAttribute('data-value');
      const optionTab = option.getAttribute('param-tab');
      let isSelected = false;

      if (optionData !== null && dataValue !== null) {
        isSelected = optionData === dataValue;
      } else if (optionTab !== null && paramTab !== null) {
        isSelected = optionTab === paramTab;
      }

      option.classList.toggle(CLASS.selected, isSelected);
    });
  }

  function applyOption(parts, option) {
    const optionLabel = option.querySelector(SELECTOR.text);
    if (!(optionLabel instanceof HTMLElement)) return false;

    const dataValue = option.getAttribute('data-value');
    const paramTab = option.getAttribute('param-tab');
    if (dataValue === null && paramTab === null) return false;

    parts.label.textContent = optionLabel.textContent.trim();

    if (dataValue !== null) parts.button.setAttribute('data-value', dataValue);
    if (paramTab !== null) parts.button.setAttribute('param-tab', paramTab);

    syncSelected(parts);
    return true;
  }

  // Опции табов несут param-tab вместо data-value. Выбор в любой группе кнопок
  // должен одинаково обновить подпись и выбранный пункт связанных дропдаунов.
  function syncTabDropdown(tabButton) {
    const value = tabButton.getAttribute('param-tab');
    if (value === null) return;

    const scope = tabButton.closest(SELECTOR.tabRoot);
    if (!(scope instanceof HTMLElement)) return;

    scope.querySelectorAll(SELECTOR.root).forEach((root) => {
      const parts = getParts(root);
      if (!parts) return;

      const match = Array.from(parts.options.querySelectorAll(SELECTOR.option)).find((option) => {
        return option.getAttribute('param-tab') === value;
      });

      if (match instanceof HTMLElement) applyOption(parts, match);
    });
  }

  function refreshScroll(root) {
    root.querySelectorAll('.js-custom-scroll').forEach((scroll) => {
      if (scroll instanceof HTMLElement) initCustomScroll(scroll);
    });
  }

  function setOpen(root, isOpen) {
    const parts = getParts(root);
    if (!parts) return;

    if (isOpen) {
      syncSelected(parts);
      refreshScroll(parts.root);
    }

    parts.root.classList.toggle(CLASS.active, isOpen);
    parts.button.setAttribute('aria-expanded', String(isOpen));
    parts.options.setAttribute('aria-hidden', String(!isOpen));
  }

  function closeOthers(current) {
    document.querySelectorAll(SELECTOR.root + '.' + CLASS.active).forEach((root) => {
      if (root !== current) setOpen(root, false);
    });
  }

  function toggle(button) {
    const parts = getParts(button);
    if (!parts) return;

    const willOpen = !parts.root.classList.contains(CLASS.active);

    if (willOpen) closeOthers(parts.root);
    setOpen(parts.root, willOpen);
  }

  function selectOption(option) {
    const parts = getParts(option);
    if (!parts || !parts.options.contains(option)) return;
    if (!applyOption(parts, option)) return;

    if (option.hasAttribute('param-tab')) syncTabDropdown(option);
    setOpen(parts.root, false);
  }

  function closeIfOutside(target) {
    document.querySelectorAll(SELECTOR.root + '.' + CLASS.active).forEach((root) => {
      const options = root.querySelector(SELECTOR.options);
      if (options && target instanceof Node && options.contains(target)) return;
      setOpen(root, false);
    });
  }

  // Уже стоящие в разметке дропдауны готовим сразу.
  // Новые после AJAX подхватит делегирование ниже — в момент клика, когда элементы уже есть.
  document.querySelectorAll(SELECTOR.root).forEach((root) => {
    const parts = getParts(root);
    if (!parts) return;

    parts.button.setAttribute('aria-expanded', 'false');
    parts.options.setAttribute('aria-hidden', 'true');

    if (!parts.button.hasAttribute('data-value') && !parts.button.hasAttribute('param-tab')) {
      const initial = parts.options.querySelector(SELECTOR.option + '[param-tab="all"]');
      if (initial instanceof HTMLElement) applyOption(parts, initial);
    }

    syncSelected(parts);
    refreshScroll(root);
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;

    const option = event.target.closest(SELECTOR.option);
    if (option) {
      event.preventDefault();
      selectOption(option);
      return;
    }

    const button = event.target.closest(SELECTOR.button);
    if (button) {
      event.preventDefault();
      toggle(button);
      return;
    }

    const tabButton = event.target.closest(SELECTOR.tabButton);
    if (tabButton instanceof HTMLElement) syncTabDropdown(tabButton);

    closeIfOutside(event.target);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    document.querySelectorAll(SELECTOR.root + '.' + CLASS.active).forEach((root) => {
      setOpen(root, false);
    });
  });
}
