const initTrackingScroll = (function () {
  'use strict';

  const EDGE = 1;

  const SELECTOR = {
    root: '.js-tracking-scroll',
    viewport: ':scope > .custom-scroll-horizontal__viewport',
  };

  const CLASS = {
    start: 'scroll-start',
    end: 'scroll-end',
  };

  const instances = new WeakMap();
  let pageObserverStarted = false;

  function isRoot(node) {
    return node instanceof HTMLElement
      && node.classList.contains('js-tracking-scroll');
  }

  function closestRoot(node) {
    let current = node instanceof Element ? node : null;

    while (current) {
      if (isRoot(current)) return current;
      current = current.parentElement;
    }

    return null;
  }

  function getScroller(root) {
    const viewport = root.querySelector(SELECTOR.viewport);
    return viewport instanceof HTMLElement ? viewport : root;
  }

  function createInstance(root) {
    let boundScroller = null;
    let rafId = 0;

    const resizeObserver = new ResizeObserver(() => scheduleUpdate());
    const mutationObserver = new MutationObserver(onInternalMutation);

    function scrollableOverflow(scroller, axis) {
      const style = getComputedStyle(scroller);
      const overflow = axis === 'x' ? style.overflowX : style.overflowY;
      const allowed = overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay';
      if (!allowed) return 0;

      return axis === 'x'
        ? scroller.scrollWidth - scroller.clientWidth
        : scroller.scrollHeight - scroller.clientHeight;
    }

    function update() {
      const scroller = getScroller(root);
      if (!(scroller instanceof HTMLElement)) return;

      const maxX = scrollableOverflow(scroller, 'x');
      const maxY = scrollableOverflow(scroller, 'y');
      const horizontal = maxX >= maxY;
      const maxScroll = horizontal ? maxX : maxY;
      const position = horizontal ? scroller.scrollLeft : scroller.scrollTop;
      const atStart = position <= EDGE;
      const atEnd = maxScroll <= EDGE || position >= maxScroll - EDGE;

      root.classList.toggle(CLASS.start, atStart);
      root.classList.toggle(CLASS.end, atEnd);
    }

    function scheduleUpdate() {
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        rafId = 0;
        update();
      });
    }

    function syncSizeObservers() {
      resizeObserver.disconnect();

      const scroller = getScroller(root);
      resizeObserver.observe(root);

      if (!(scroller instanceof HTMLElement)) return;

      if (scroller !== root) resizeObserver.observe(scroller);

      scroller.querySelectorAll('*').forEach((node) => {
        resizeObserver.observe(node);
      });
    }

    function bindScroller() {
      const scroller = getScroller(root);
      if (boundScroller === scroller) return;

      if (boundScroller) {
        boundScroller.removeEventListener('scroll', scheduleUpdate);
        boundScroller.removeEventListener('load', scheduleUpdate, true);
      }

      boundScroller = scroller;
      if (!boundScroller) return;

      boundScroller.addEventListener('scroll', scheduleUpdate, { passive: true });
      boundScroller.addEventListener('load', scheduleUpdate, true);
    }

    function syncMutations() {
      mutationObserver.disconnect();
      mutationObserver.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    function onInternalMutation(mutations) {
      const structureChanged = mutations.some((mutation) => mutation.type === 'childList');

      if (structureChanged) {
        bindScroller();
        syncSizeObservers();
        syncMutations();
      }

      scheduleUpdate();
    }

    bindScroller();
    syncSizeObservers();
    syncMutations();
    update();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleUpdate).catch(() => {});
    }

    return {
      update: scheduleUpdate,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);

        resizeObserver.disconnect();
        mutationObserver.disconnect();

        if (boundScroller) {
          boundScroller.removeEventListener('scroll', scheduleUpdate);
          boundScroller.removeEventListener('load', scheduleUpdate, true);
        }

        root.classList.remove(CLASS.start, CLASS.end);
      },
    };
  }

  function initRoot(root) {
    if (!isRoot(root)) return;

    const current = instances.get(root);
    if (current) {
      current.update();
      return;
    }

    instances.set(root, createInstance(root));
  }

  function destroyRoot(root) {
    const current = instances.get(root);
    if (!current) return;

    current.destroy();
    instances.delete(root);
  }

  function initIn(scope) {
    const host = scope instanceof Element || scope instanceof Document
      ? scope
      : document;

    if (isRoot(host)) {
      initRoot(host);
    }

    host.querySelectorAll(SELECTOR.root).forEach((node) => {
      if (isRoot(node)) initRoot(node);
    });
  }

  function startPageObserver() {
    if (pageObserverStarted) return;
    pageObserverStarted = true;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;

          if (isRoot(node)) initRoot(node);
          node.querySelectorAll(SELECTOR.root).forEach((item) => {
            if (isRoot(item)) initRoot(item);
          });

          const parentRoot = closestRoot(node);
          if (parentRoot) initRoot(parentRoot);
        });

        mutation.removedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;

          if (isRoot(node)) destroyRoot(node);
          node.querySelectorAll(SELECTOR.root).forEach((item) => {
            if (isRoot(item)) destroyRoot(item);
          });
        });
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  return function initTrackingScroll(scope) {
    initIn(scope);
    startPageObserver();
  };
})();

export { initTrackingScroll };
