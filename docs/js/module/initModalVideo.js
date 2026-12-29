import { lockPageScroll } from './pageScrollLock.js';

let isInitialized = false;
let lastTrigger = null;

const MODAL_ID = 'modal-video';
const SCROLL_LOCK = 'modal';

const SELECTOR = {
  box: '.js-box-video',
  button: '.js-box-video-btn',
  player: '.js-modal-video-player',
  close: '.js-close-modal',
};

const OWN_VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v)(?:$|[?#])/i;
const watchedModals = new WeakSet();

function getModalParts() {
  const modal = document.getElementById(MODAL_ID);
  if (!(modal instanceof HTMLElement)) return null;

  const player = modal.querySelector(SELECTOR.player);
  const closeButton = modal.querySelector(SELECTOR.close);

  if (!(player instanceof HTMLElement) || !(closeButton instanceof HTMLElement)) {
    return null;
  }

  return { modal, player, closeButton };
}

function normalizeSrc(value) {
  const src = String(value || '').trim();
  if (!src || src.length > 2048) return '';
  if (/^(javascript|data|blob):/i.test(src)) return '';

  try {
    const url = new URL(src, window.location.href);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.href;
  } catch (error) {
    return '';
  }
}

function isOwnVideo(src) {
  if (OWN_VIDEO_EXT.test(src)) return true;

  try {
    const url = new URL(src, window.location.href);
    return url.origin === window.location.origin;
  } catch (error) {
    return false;
  }
}

function withAutoplay(src) {
  try {
    const url = new URL(src, window.location.href);
    if (!url.searchParams.has('autoplay')) {
      url.searchParams.set('autoplay', '1');
    }
    return url.href;
  } catch (error) {
    return src;
  }
}

function createMedia(src) {
  if (isOwnVideo(src)) {
    const video = document.createElement('video');
    video.className = 'modal-video__media';
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    video.src = src;
    return video;
  }

  const iframe = document.createElement('iframe');
  iframe.className = 'modal-video__media';
  iframe.src = withAutoplay(src);
  iframe.title = 'Видео';
  iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock';
  iframe.allowFullscreen = true;
  return iframe;
}

function clearPlayer(player) {
  if (!(player instanceof HTMLElement)) return;

  player.querySelectorAll('video').forEach((video) => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });

  player.querySelectorAll('iframe').forEach((frame) => {
    frame.src = 'about:blank';
  });

  player.replaceChildren();
}

function restoreFocus() {
  const trigger = lastTrigger;
  lastTrigger = null;

  if (!(trigger instanceof HTMLElement) || !trigger.isConnected) return;
  if (document.querySelector('.modal.show')) return;

  trigger.focus();
}

function watchModal(modal, player) {
  if (watchedModals.has(modal)) return;
  watchedModals.add(modal);

  const observer = new MutationObserver(() => {
    if (modal.classList.contains('show')) return;
    clearPlayer(player);
    restoreFocus();
  });

  observer.observe(modal, {
    attributes: true,
    attributeFilter: ['class'],
  });
}

function openModal(modal) {
  if (window.modal && typeof window.modal.open === 'function') {
    window.modal.open(MODAL_ID);
    return;
  }

  document.querySelectorAll('.modal.show').forEach((item) => {
    item.classList.remove('show');
  });

  lockPageScroll(SCROLL_LOCK);
  modal.classList.add('show');
}

function openVideo(button) {
  const box = button.closest(SELECTOR.box);
  if (!(box instanceof HTMLElement)) {
    console.warn('Видео: не найден блок .js-box-video');
    return;
  }

  const src = normalizeSrc(box.getAttribute('data-video'));
  if (!src) {
    console.warn('Видео: не указан корректный data-video');
    return;
  }

  const parts = getModalParts();
  if (!parts) {
    console.warn('Видео: не найдена модалка или её элементы');
    return;
  }

  const { modal, player, closeButton } = parts;

  watchModal(modal, player);
  clearPlayer(player);

  const media = createMedia(src);
  player.appendChild(media);
  lastTrigger = button;
  openModal(modal);

  if (media instanceof HTMLVideoElement) {
    const playPromise = media.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        console.warn('Видео: автовоспроизведение заблокировано браузером');
      });
    }
  }

  closeButton.focus();
}

function onClick(event) {
  try {
    if (!(event.target instanceof Element)) return;

    const button = event.target.closest(SELECTOR.button);
    if (!(button instanceof HTMLElement)) return;

    openVideo(button);
  } catch (error) {
    console.error('Видео: не удалось открыть модалку', error);
  }
}

export function initModalVideo() {
  if (isInitialized) return;
  isInitialized = true;

  // capture: клик по кнопке внутри Swiper не всплывает до document
  document.addEventListener('click', onClick, true);
}
