const SELECTOR = '.create-step';
const ITEM_SELECTOR = ':scope > .create-step__item';
const ACTIVE_CLASS = /^step-(\d+)$/;
const MOBILE_QUERY = '(max-width: 991px)';

let isInitialized = false;

function getActiveItem(root) {
  const items = root.querySelectorAll(ITEM_SELECTOR);
  let index = 0;

  root.classList.forEach((className) => {
    const match = ACTIVE_CLASS.exec(className);
    if (match) index = Number(match[1]);
  });

  if (index < 1) return null;

  const item = items[index - 1];
  return item instanceof HTMLElement ? item : null;
}

function alignActiveStep(root, isMobile) {
  if (!isMobile) {
    if (root.scrollLeft !== 0) root.scrollLeft = 0;
    return;
  }

  const item = getActiveItem(root);
  if (!item) return;

  const rootRect = root.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  const nextLeft = root.scrollLeft + (itemRect.left - rootRect.left);

  if (Math.abs(root.scrollLeft - nextLeft) > 0.5) {
    root.scrollLeft = nextLeft;
  }
}

export function initCreateStep() {
  if (isInitialized) return;
  isInitialized = true;

  const roots = document.querySelectorAll(SELECTOR);
  if (!roots.length) return;

  const mediaQuery = window.matchMedia(MOBILE_QUERY);

  function alignAll() {
    const isMobile = mediaQuery.matches;

    roots.forEach((root) => {
      if (root instanceof HTMLElement) alignActiveStep(root, isMobile);
    });
  }

  alignAll();
  requestAnimationFrame(alignAll);

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', alignAll);
  } else {
    mediaQuery.addListener(alignAll);
  }

  window.addEventListener('resize', alignAll);
}
