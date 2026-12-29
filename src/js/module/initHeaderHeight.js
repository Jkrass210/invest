let isInitialized = false;

const SELECTOR = {
  header: '.header',
};

export function initHeaderHeight() {
  if (isInitialized) return;
  isInitialized = true;

  const header = document.querySelector(SELECTOR.header);
  if (!(header instanceof HTMLElement)) return;

  const root = document.documentElement;
  let frameId = 0;

  function sync() {
    frameId = 0;
    const height = Math.ceil(header.getBoundingClientRect().height);
    const value = `${height}px`;

    if (root.style.getPropertyValue('--header-height') === value) return;

    root.style.setProperty('--header-height', value);
  }

  function requestSync() {
    if (frameId) return;
    frameId = window.requestAnimationFrame(sync);
  }

  sync();

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(requestSync);
    observer.observe(header);
    return;
  }

  window.addEventListener('resize', requestSync);
}
