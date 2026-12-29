const owners = new Set();
let isScrollLocked = false;
let compensatedNodes = [];
let lockedScrollY = 0;
let previousBodyTop = '';

// Ширина именно видимой полосы этого окна: у классического скроллбара
// это 12–17px и больше, у overlay — 0. Замерять нужно до overflow: hidden.
function getScrollbarWidth() {
  return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
}

function isFullBleedFixed(el) {
  const style = getComputedStyle(el);
  if (style.position !== 'fixed') return false;
  if (style.display === 'none' || style.visibility === 'hidden') return false;

  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return false;

  const layoutWidth = document.documentElement.clientWidth;
  return rect.left <= 1 && rect.right >= layoutWidth - 1;
}

function applyLock() {
  const scrollbarWidth = getScrollbarWidth();
  lockedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  document.documentElement.style.setProperty('--scrollbar-compensate', scrollbarWidth + 'px');

  if (scrollbarWidth > 0) {
    const targets = [];

    document.querySelectorAll('body *').forEach(function (el) {
      if (el.closest('.modal')) return;
      if (isFullBleedFixed(el)) targets.push(el);
    });

    targets.forEach(function (el) {
      compensatedNodes.push({
        el: el,
        paddingRight: el.style.paddingRight
      });

      const current = parseFloat(getComputedStyle(el).paddingRight) || 0;
      el.style.paddingRight = (current + scrollbarWidth) + 'px';
    });
  }

  previousBodyTop = document.body.style.top;
  document.body.style.top = '-' + lockedScrollY + 'px';
  document.body.classList.add('modal-open');
  isScrollLocked = true;
}

function applyUnlock() {
  if (!isScrollLocked) return;

  const scrollY = lockedScrollY;
  isScrollLocked = false;
  document.body.classList.remove('modal-open');
  document.body.style.top = previousBodyTop;
  document.documentElement.style.removeProperty('--scrollbar-compensate');

  compensatedNodes.forEach(function (item) {
    item.el.style.paddingRight = item.paddingRight;
  });
  compensatedNodes = [];

  window.scrollTo(0, scrollY);
}

export function lockPageScroll(owner) {
  const wasLocked = owners.size > 0;
  owners.add(owner);
  if (!wasLocked) applyLock();
}

export function unlockPageScroll(owner) {
  if (!owners.delete(owner)) return;
  if (owners.size === 0) applyUnlock();
}
