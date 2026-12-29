import { lockPageScroll, unlockPageScroll } from './pageScrollLock.js';

let isInitialized = false;

const SELECTOR = {
  menu: '.js-burger-menu',
  button: '.js-burger-btn',
  close: '.js-burger-menu-close',
};

const CLASS = {
  active: 'active',
};

const SCROLL_LOCK = 'burger';

const CONFIG = {
  media: '(max-width: 991px)',
};

export function initBurgerMenu() {
  if (isInitialized) return;
  isInitialized = true;

  const mediaQuery = window.matchMedia(CONFIG.media);

  function isMobile() {
    return mediaQuery.matches;
  }

  function syncScrollLock(isOpened) {
    if (isOpened && isMobile()) {
      lockPageScroll(SCROLL_LOCK);
      return;
    }

    unlockPageScroll(SCROLL_LOCK);
  }

  function getElements() {
    const menu = document.querySelector(SELECTOR.menu);
    const buttons = document.querySelectorAll(SELECTOR.button);

    if (!menu || buttons.length === 0) {
      return null;
    }

    return { menu, buttons };
  }

  function setOpen(isOpened) {
    const elements = getElements();
    if (!elements) return;

    const { menu, buttons } = elements;

    menu.classList.toggle(CLASS.active, isOpened);
    buttons.forEach((button) => {
      button.classList.toggle(CLASS.active, isOpened);
      button.setAttribute('aria-expanded', String(isOpened));
    });

    syncScrollLock(isOpened);
  }

  function closeMenu() {
    setOpen(false);
  }

  function toggleMenu() {
    const elements = getElements();
    if (!elements) return;

    setOpen(!elements.menu.classList.contains(CLASS.active));
  }

  function isMenuTarget(target) {
    if (!(target instanceof Element)) return false;

    return Boolean(
      target.closest(SELECTOR.menu) ||
      target.closest(SELECTOR.button)
    );
  }

  function closeIfOutside(target) {
    const elements = getElements();
    if (!elements?.menu.classList.contains(CLASS.active)) return false;
    if (isMenuTarget(target)) return false;

    closeMenu();
    return true;
  }

  // Swiper глотает первый click по слайду, поэтому закрываем на pointerdown
  // в capture — событие приходит раньше, чем его перехватит слайдер.
  document.addEventListener('pointerdown', (event) => {
    if (!closeIfOutside(event.target)) return;

    if (event.target instanceof Element && event.target.closest('.swiper-container')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  document.addEventListener('click', (event) => {
    const button = event.target.closest(SELECTOR.button);
    if (button) {
      toggleMenu();
      return;
    }

    const closeButton = event.target.closest(SELECTOR.close);
    if (closeButton && closeButton.closest(SELECTOR.menu)) {
      closeMenu();
      return;
    }

    closeIfOutside(event.target);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
    }
  });

  mediaQuery.addEventListener('change', () => {
    const elements = getElements();
    syncScrollLock(Boolean(elements?.menu.classList.contains(CLASS.active)));
  });
}
