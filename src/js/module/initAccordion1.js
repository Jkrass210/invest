(function initAccordion1() {
  const LIST_SELECTOR = '.js-accordion-list';
  const ITEM_SELECTOR = '.js-accordion-item';
  const BTN_SELECTOR = '.js-accordion-btn';
  const CONTENT_SELECTOR = '.js-accordion-content';
  const ACTIVE_CLASS = 'active';

  if (document.documentElement.dataset.accordion1Init === 'true') {
    return;
  }

  document.documentElement.dataset.accordion1Init = 'true';

  function getParts(btn) {
    const item = btn.closest(ITEM_SELECTOR);
    if (!item) return null;

    const list = item.closest(LIST_SELECTOR);
    const content = item.querySelector(CONTENT_SELECTOR);

    if (!list || !content) return null;

    return { item, list, content };
  }

  function setExpanded(item, isOpen) {
    const btn = item.querySelector(BTN_SELECTOR);
    if (btn) {
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }
  }

  function closeItem(item) {
    item.classList.remove(ACTIVE_CLASS);
    setExpanded(item, false);
  }

  function closeOthers(list, currentItem) {
    list.querySelectorAll(ITEM_SELECTOR + '.' + ACTIVE_CLASS).forEach(function (item) {
      if (item !== currentItem) {
        closeItem(item);
      }
    });
  }

  function openItem(item, list) {
    closeOthers(list, item);
    item.classList.add(ACTIVE_CLASS);
    setExpanded(item, true);
  }

  document.addEventListener('click', function (event) {
    const btn = event.target.closest(BTN_SELECTOR);
    if (!btn) return;

    const parts = getParts(btn);
    if (!parts) return;

    event.preventDefault();

    if (parts.item.classList.contains(ACTIVE_CLASS)) {
      closeItem(parts.item);
      return;
    }

    openItem(parts.item, parts.list);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;

    document.querySelectorAll(ITEM_SELECTOR + '.' + ACTIVE_CLASS).forEach(closeItem);
  });
})();
