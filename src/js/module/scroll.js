const initCustomScroll = (function () {
  'use strict';

  const MIN_THUMB = 24;

  const SELECTOR = {
    root: '.js-custom-scroll',
    viewport: '.custom-scroll__viewport',
    track: '.custom-scroll__track',
    thumb: '.custom-scroll__thumb',
  };

  const CLASS = {
    visible: 'is-visible',
    dragging: 'is-dragging',
  };

  const instances = new WeakMap();
  let pageObserverStarted = false;

  function isVerticalRoot(node) {
    return node instanceof HTMLElement
      && node.classList.contains('js-custom-scroll')
      && !node.classList.contains('js-custom-scroll-horizontal');
  }

  function closestVerticalRoot(node) {
    let current = node instanceof Element ? node : null;

    while (current) {
      if (isVerticalRoot(current)) return current;
      current = current.parentElement;
    }

    return null;
  }

  function getParts(root) {
    const track = root.querySelector(':scope > .custom-scroll__track');

    return {
      viewport: root.querySelector(':scope > .custom-scroll__viewport'),
      track,
      thumb: track ? track.querySelector(':scope > .custom-scroll__thumb') : null,
    };
  }

  function isValid(root) {
    const { viewport, track, thumb } = getParts(root);
    return !!(viewport && track && thumb);
  }

  function createInstance(root) {
    let dragging = false;
    let dragStartY = 0;
    let dragStartScrollTop = 0;
    let boundViewport = null;
    let rafId = 0;

    const resizeObserver = new ResizeObserver(() => scheduleUpdate());
    const mutationObserver = new MutationObserver(onInternalMutation);

    function getMetrics() {
      const { viewport, track } = getParts(root);
      if (!viewport || !track) {
        return { overflow: 0, thumbHeight: 0, maxOffset: 0 };
      }

      const overflow = viewport.scrollHeight - viewport.clientHeight;
      const trackHeight = track.clientHeight;
      const thumbHeight = Math.max(
        MIN_THUMB,
        (viewport.clientHeight / Math.max(viewport.scrollHeight, 1)) * trackHeight,
      );
      const maxOffset = Math.max(trackHeight - thumbHeight, 0);

      return { overflow, thumbHeight, maxOffset };
    }

    function updateThumb() {
      const { viewport, track, thumb } = getParts(root);
      if (!viewport || !track || !thumb) return;

      const { overflow, thumbHeight, maxOffset } = getMetrics();

      if (overflow <= 0) {
        track.classList.remove(CLASS.visible);
        thumb.style.height = '0px';
        thumb.style.transform = 'translateY(0)';
        return;
      }

      const offset = (viewport.scrollTop / overflow) * maxOffset;

      track.classList.add(CLASS.visible);
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translateY(${offset}px)`;
    }

    function scheduleUpdate() {
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateThumb();
      });
    }

    function setScrollRatio(ratio) {
      const { viewport } = getParts(root);
      const { overflow } = getMetrics();
      if (!viewport || overflow <= 0) return;

      viewport.scrollTop = Math.min(1, Math.max(0, ratio)) * overflow;
    }

    function syncSizeObservers() {
      resizeObserver.disconnect();

      const { viewport, track } = getParts(root);
      if (!viewport) return;

      resizeObserver.observe(root);
      resizeObserver.observe(viewport);
      if (track) resizeObserver.observe(track);

      viewport.querySelectorAll('*').forEach((node) => {
        resizeObserver.observe(node);
      });
    }

    function bindViewport() {
      const { viewport } = getParts(root);
      if (boundViewport === viewport) return;

      if (boundViewport) {
        boundViewport.removeEventListener('scroll', scheduleUpdate);
        boundViewport.removeEventListener('load', scheduleUpdate, true);
      }

      boundViewport = viewport;
      if (!boundViewport) return;

      if (!boundViewport.hasAttribute('tabindex')) {
        boundViewport.setAttribute('tabindex', '0');
      }

      boundViewport.addEventListener('scroll', scheduleUpdate, { passive: true });
      boundViewport.addEventListener('load', scheduleUpdate, true);
    }

    function syncMutations() {
      mutationObserver.disconnect();
      mutationObserver.observe(root, { childList: true });

      const { viewport } = getParts(root);
      if (viewport) {
        mutationObserver.observe(viewport, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
    }

    function onInternalMutation(mutations) {
      const structureChanged = mutations.some((mutation) => mutation.type === 'childList');

      if (structureChanged) {
        bindViewport();
        syncSizeObservers();
        syncMutations();
      }

      scheduleUpdate();
    }

    function onPointerDown(event) {
      if (!(event.target instanceof Element)) return;

      const nearest = event.target.closest('.js-custom-scroll, .js-custom-scroll-horizontal');
      if (nearest !== root) return;

      const { viewport, track, thumb } = getParts(root);
      if (!viewport || !track || !thumb) return;

      const isThumb = event.target === thumb || thumb.contains(event.target);
      const isTrack = event.target === track;

      if (!isThumb && !isTrack) return;

      event.preventDefault();
      event.stopPropagation();

      if (isTrack && !isThumb) {
        const { thumbHeight, maxOffset } = getMetrics();
        if (maxOffset <= 0) return;

        const y = event.clientY - track.getBoundingClientRect().top;
        setScrollRatio((y - thumbHeight / 2) / maxOffset);
        return;
      }

      dragging = true;
      dragStartY = event.clientY;
      dragStartScrollTop = viewport.scrollTop;
      root.classList.add(CLASS.dragging);
      thumb.setPointerCapture(event.pointerId);
    }

    function onPointerMove(event) {
      if (!dragging) return;

      const { viewport } = getParts(root);
      const { overflow, maxOffset } = getMetrics();
      if (!viewport || maxOffset <= 0) return;

      const delta = event.clientY - dragStartY;
      viewport.scrollTop = dragStartScrollTop + (delta / maxOffset) * overflow;
    }

    function onPointerUp() {
      dragging = false;
      root.classList.remove(CLASS.dragging);
    }

    function onPointerMoveCaptured(event) {
      if (!dragging) return;
      onPointerMove(event);
    }

    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('pointermove', onPointerMoveCaptured);
    root.addEventListener('pointerup', onPointerUp);
    root.addEventListener('pointercancel', onPointerUp);

    bindViewport();
    syncSizeObservers();
    syncMutations();
    updateThumb();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleUpdate).catch(() => {});
    }

    return {
      update: scheduleUpdate,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);

        resizeObserver.disconnect();
        mutationObserver.disconnect();

        root.removeEventListener('pointerdown', onPointerDown);
        root.removeEventListener('pointermove', onPointerMoveCaptured);
        root.removeEventListener('pointerup', onPointerUp);
        root.removeEventListener('pointercancel', onPointerUp);
        root.classList.remove(CLASS.dragging);

        if (boundViewport) {
          boundViewport.removeEventListener('scroll', scheduleUpdate);
          boundViewport.removeEventListener('load', scheduleUpdate, true);
        }
      },
    };
  }

  function initRoot(root) {
    if (!isVerticalRoot(root)) return;
    if (!isValid(root)) return;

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

    if (isVerticalRoot(host)) {
      initRoot(host);
    }

    host.querySelectorAll(SELECTOR.root).forEach((node) => {
      if (isVerticalRoot(node)) initRoot(node);
    });
  }

  function startPageObserver() {
    if (pageObserverStarted) return;
    pageObserverStarted = true;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;

          if (isVerticalRoot(node)) initRoot(node);
          node.querySelectorAll(SELECTOR.root).forEach((item) => {
            if (isVerticalRoot(item)) initRoot(item);
          });

          const parentRoot = closestVerticalRoot(node);
          if (parentRoot) initRoot(parentRoot);
        });

        mutation.removedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;

          if (isVerticalRoot(node)) destroyRoot(node);
          node.querySelectorAll(SELECTOR.root).forEach((item) => {
            if (isVerticalRoot(item)) destroyRoot(item);
          });
        });
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  return function initCustomScroll(scope) {
    initIn(scope);
    startPageObserver();
  };
})();

export { initCustomScroll };
