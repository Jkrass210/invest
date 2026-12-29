import { initSwiperElement } from './swiper.js';

const PARAM_ATTR = 'param-swip';

let isInitialized = false;

function getSwipParam(node) {
  if (!(node instanceof Element)) return '';

  const value = node.getAttribute(PARAM_ATTR);
  return value ? value.trim() : '';
}

function getButtons(root) {
  const nav = root.querySelector('.js-swip-line-nav');
  if (!nav) return [];

  return Array.prototype.filter.call(nav.children, function (node) {
    return node.nodeType === 1 && node.classList.contains('js-swip-choice');
  });
}

function getBoxes(root) {
  const wrap = root.querySelector('.js-swip-boxs-swipers');
  if (!wrap) return [];

  return Array.prototype.filter.call(wrap.children, function (node) {
    return node.nodeType === 1 && node.classList.contains('js-swip-box-swiper');
  });
}

function findByParam(nodes, param) {
  if (!param) return null;

  for (let i = 0; i < nodes.length; i++) {
    if (getSwipParam(nodes[i]) === param) return nodes[i];
  }

  return null;
}

function firstMatchedParam(buttons, boxes) {
  for (let i = 0; i < buttons.length; i++) {
    const param = getSwipParam(buttons[i]);
    if (param && findByParam(boxes, param)) return param;
  }

  return '';
}

function revealChoice(button) {
  const viewport = button.closest('.custom-scroll-horizontal__viewport');
  if (!(viewport instanceof HTMLElement)) return;

  const buttonRect = button.getBoundingClientRect();
  const viewRect = viewport.getBoundingClientRect();
  const edge = 4;

  if (buttonRect.width <= 0 || viewRect.width <= 0) return;

  if (buttonRect.left < viewRect.left + edge) {
    viewport.scrollLeft -= (viewRect.left + edge) - buttonRect.left;
    return;
  }

  if (buttonRect.right > viewRect.right - edge) {
    viewport.scrollLeft += buttonRect.right - (viewRect.right - edge);
  }
}

function setButtonState(button, isActive) {
  button.classList.toggle('is-active', isActive);
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
}

function setBoxState(box, isActive) {
  box.classList.toggle('is-active', isActive);

  if (isActive) {
    box.removeAttribute('aria-hidden');
    return;
  }

  box.setAttribute('aria-hidden', 'true');
}

function mountSliders(box, updateExisting) {
  const sliders = box.querySelectorAll('.swiper-container');

  Array.prototype.forEach.call(sliders, function (slider) {
    if (!(slider instanceof HTMLElement)) return;

    if (slider.swiper) {
      if (updateExisting) slider.swiper.update();
      return;
    }

    if (slider.dataset.swipMounted === 'true') return;

    slider.dataset.swipMounted = 'true';

    try {
      const instance = initSwiperElement(slider);

      if (!instance && !slider.swiper) {
        delete slider.dataset.swipMounted;
      }
    } catch (error) {
      delete slider.dataset.swipMounted;
      console.error('Не удалось инициализировать слайдер', slider, error);
    }
  });
}

function activate(root, param) {
  const buttons = getButtons(root);
  const boxes = getBoxes(root);

  if (!param || !findByParam(buttons, param) || !findByParam(boxes, param)) return;

  buttons.forEach(function (button) {
    const isActive = getSwipParam(button) === param;
    setButtonState(button, isActive);
    if (isActive) revealChoice(button);
  });

  boxes.forEach(function (box) {
    const isActive = getSwipParam(box) === param;
    setBoxState(box, isActive);

    if (isActive) mountSliders(box, true);
  });
}

function activeParam(buttons, boxes) {
  for (let i = 0; i < buttons.length; i++) {
    if (!buttons[i].classList.contains('is-active')) continue;

    const param = getSwipParam(buttons[i]);
    if (param && findByParam(boxes, param)) return param;
  }

  return '';
}

function ensureRoot(root) {
  if (!(root instanceof HTMLElement)) return;

  const buttons = getButtons(root);
  const boxes = getBoxes(root);
  if (!buttons.length || !boxes.length) return;

  const param = activeParam(buttons, boxes) || firstMatchedParam(buttons, boxes);
  if (!param) return;

  const matchedBoxes = boxes.filter(function (box) {
    return getSwipParam(box) === param;
  });
  const alreadyActive = matchedBoxes.length > 0 && matchedBoxes.every(function (box) {
    return box.classList.contains('is-active');
  });

  if (alreadyActive && activeParam(buttons, boxes) === param) {
    matchedBoxes.forEach(function (box) {
      mountSliders(box, false);
    });
    buttons.forEach(function (button) {
      if (button.classList.contains('is-active')) revealChoice(button);
    });
    return;
  }

  activate(root, param);
}

function onClick(event) {
  const button = event.target.closest('.js-swip-choice');
  if (!button || button.classList.contains('is-active')) return;

  const root = button.closest('.js-swip-tabs');
  if (!root) return;

  activate(root, getSwipParam(button));
}

function nextButtonIndex(buttons, boxes, current, direction) {
  if (!buttons.length) return -1;

  let index = current;

  for (let step = 0; step < buttons.length; step++) {
    index = (index + direction + buttons.length) % buttons.length;
    const param = getSwipParam(buttons[index]);
    if (param && findByParam(boxes, param)) return index;
  }

  return -1;
}

function onKeydown(event) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;

  const button = event.target.closest('.js-swip-choice');
  if (!button) return;

  const root = button.closest('.js-swip-tabs');
  if (!root) return;

  const buttons = getButtons(root);
  const boxes = getBoxes(root);
  const current = buttons.indexOf(button);
  if (current < 0) return;

  const direction = event.key === 'ArrowRight' ? 1 : -1;
  const next = nextButtonIndex(buttons, boxes, current, direction);
  if (next < 0) return;

  event.preventDefault();
  activate(root, getSwipParam(buttons[next]));

  if (typeof buttons[next].focus === 'function') {
    buttons[next].focus();
  }
}

function collectRoots(node, bucket) {
  if (!(node instanceof Element)) return;

  if (node.classList.contains('js-swip-tabs')) bucket.add(node);

  if (typeof node.querySelectorAll === 'function') {
    const nested = node.querySelectorAll('.js-swip-tabs');
    Array.prototype.forEach.call(nested, function (root) {
      bucket.add(root);
    });
  }

  const parentRoot = node.closest('.js-swip-tabs');
  if (parentRoot) bucket.add(parentRoot);
}

function watchTabs() {
  if (!('MutationObserver' in window)) return;

  const observer = new MutationObserver(function (mutations) {
    const roots = new Set();

    for (let i = 0; i < mutations.length; i++) {
      const addedNodes = mutations[i].addedNodes;

      for (let j = 0; j < addedNodes.length; j++) {
        collectRoots(addedNodes[j], roots);
      }
    }

    roots.forEach(ensureRoot);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

export function initSwipTabs() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);

  const roots = document.querySelectorAll('.js-swip-tabs');
  Array.prototype.forEach.call(roots, ensureRoot);

  watchTabs();
}
