import { lockPageScroll, unlockPageScroll } from './pageScrollLock.js';

let isInitialized = false;

const SCROLL_LOCK = 'modal';

export function initModal() {
  if (isInitialized) return;
  isInitialized = true;

  function openModal(modalId) {
    document.querySelectorAll('.modal').forEach(function (modal) {
      modal.classList.remove('show');
    });

    const modal = document.getElementById(modalId);
    if (!modal) {
      unlockPageScroll(SCROLL_LOCK);
      return;
    }

    lockPageScroll(SCROLL_LOCK);
    modal.classList.add('show');
  }

  function closeModal() {
    const hadOpenModal = Boolean(document.querySelector('.modal.show'));

    document.querySelectorAll('.modal').forEach(function (modal) {
      modal.classList.remove('show');
    });

    if (hadOpenModal) {
      unlockPageScroll(SCROLL_LOCK);
    }
  }

  let isPointerDownOnOverlay = false;

  document.addEventListener('mousedown', function (e) {
    const modal = e.target.closest('.modal.show');
    isPointerDownOnOverlay = Boolean(modal && e.target === modal);
  });

  document.addEventListener('touchstart', function (e) {
    const modal = e.target.closest('.modal.show');
    isPointerDownOnOverlay = Boolean(modal && e.target === modal);
  }, { passive: true });

  // Открытие / закрытие (делегирование — работает и после AJAX)
  document.addEventListener('click', function (e) {
    const openButton = e.target.closest('.js-open-modal');
    if (openButton) {
      e.preventDefault();
      const modalId = openButton.getAttribute('data-modal');
      if (modalId) {
        openModal(modalId);
      }
      return;
    }

    const closeButton = e.target.closest('.js-close-modal');
    if (closeButton) {
      closeModal();
      return;
    }

    // Закрытие только если и mousedown, и click были на оверлее
    const modal = e.target.closest('.modal');
    if (modal && e.target === modal && isPointerDownOnOverlay) {
      closeModal();
    }

    isPointerDownOnOverlay = false;
  });

  // Закрытие по Esc
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal();
    }
  });

  // если нужно дергать извне
  window.modal = {
    open: openModal,
    close: closeModal
  };
}
