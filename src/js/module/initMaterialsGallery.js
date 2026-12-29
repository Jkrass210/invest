const SELECTOR = {
  root: '.js-materials-gallery',
  drop: '.js-materials-gallery-drop',
  choose: '.js-materials-gallery-choose',
  input: '.js-materials-gallery-input',
  list: '.js-materials-gallery-list',
  template: '.js-materials-gallery-template',
  item: '.materials-gallery__item',
  remove: '.js-materials-gallery-remove',
  grip: '.js-materials-gallery-grip',
  badge: '.js-materials-gallery-badge',
  name: '.js-materials-gallery-name',
  position: '.js-materials-gallery-position',
  count: '.js-materials-gallery-count',
  max: '.js-materials-gallery-max',
};

const CLASS = {
  dragover: 'is-dragover',
  dragging: 'is-dragging',
  cover: 'materials-gallery__badge--cover',
  placeholder: 'materials-gallery__placeholder',
};

const MAX_BYTES = 10 * 1024 * 1024;
const DRAG_THRESHOLD = 4;
const TYPES = new Set(['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp', 'image/x-png']);
const EXT = /\.(jpe?g|png|webp)$/i;

const filesByItem = new WeakMap();

let isInitialized = false;
let dragState = null;

function getMax(root) {
  const value = Number.parseInt(root.getAttribute('data-max') || '', 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

function isAllowed(file) {
  const typeOk = TYPES.has(file.type) || EXT.test(file.name);
  return typeOk && file.size > 0 && file.size <= MAX_BYTES;
}

function getItems(root) {
  const list = root.querySelector(SELECTOR.list);
  if (!(list instanceof HTMLElement)) return [];
  return Array.from(list.querySelectorAll(SELECTOR.item));
}

function revokePreview(item) {
  const url = item.dataset.previewUrl;
  if (!url) return;
  URL.revokeObjectURL(url);
  delete item.dataset.previewUrl;
}

function syncInput(root, items) {
  const input = root.querySelector(SELECTOR.input);
  if (!(input instanceof HTMLInputElement) || typeof DataTransfer === 'undefined') return;

  const transfer = new DataTransfer();
  items.forEach((item) => {
    const file = filesByItem.get(item);
    if (file instanceof File) transfer.items.add(file);
  });
  input.files = transfer.files;
}

function refresh(root) {
  const items = getItems(root);
  const max = getMax(root);
  const total = items.length;
  const count = root.querySelector(SELECTOR.count);
  const maxNode = root.querySelector(SELECTOR.max);
  const choose = root.querySelector(SELECTOR.choose);

  if (count) count.textContent = String(total);
  if (maxNode) maxNode.textContent = String(max);
  if (choose instanceof HTMLButtonElement) choose.disabled = total >= max;

  items.forEach((item, index) => {
    const badge = item.querySelector(SELECTOR.badge);
    const position = item.querySelector(SELECTOR.position);
    const isCover = index === 0;

    if (badge) {
      badge.textContent = isCover ? 'Обложка' : String(index + 1);
      badge.classList.toggle(CLASS.cover, isCover);
    }

    if (position) position.textContent = `Позиция ${index + 1} из ${total}`;
  });

  syncInput(root, items);
}

function createItem(root, file) {
  const template = root.querySelector(SELECTOR.template);
  if (!(template instanceof HTMLTemplateElement)) return null;

  const fragment = template.content.cloneNode(true);
  const item = fragment.querySelector(SELECTOR.item);
  if (!(item instanceof HTMLElement)) return null;

  const image = item.querySelector('img');
  const name = item.querySelector(SELECTOR.name);
  const url = URL.createObjectURL(file);

  if (image instanceof HTMLImageElement) {
    image.src = url;
    image.alt = file.name;
  }

  if (name) name.textContent = file.name;

  item.dataset.previewUrl = url;
  filesByItem.set(item, file);
  return item;
}

function addFiles(root, fileList) {
  const list = root.querySelector(SELECTOR.list);
  if (!(list instanceof HTMLElement)) return;

  let room = getMax(root) - getItems(root).length;

  Array.from(fileList).forEach((file) => {
    if (room <= 0 || !isAllowed(file)) return;
    const item = createItem(root, file);
    if (!item) return;
    list.appendChild(item);
    room -= 1;
  });

  refresh(root);
}

function removeItem(root, item) {
  revokePreview(item);
  filesByItem.delete(item);
  item.remove();
  refresh(root);
}

function dropZoneFrom(event) {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [];

  for (let index = 0; index < path.length; index += 1) {
    const node = path[index];
    if (!(node instanceof Element)) continue;
    const drop = node.closest(SELECTOR.drop);
    if (drop instanceof HTMLElement) return drop;
  }

  if (!(event.target instanceof Element)) return null;
  const drop = event.target.closest(SELECTOR.drop);
  return drop instanceof HTMLElement ? drop : null;
}

function onClick(event) {
  if (!(event.target instanceof Element)) return;

  const remove = event.target.closest(SELECTOR.remove);
  if (remove) {
    const item = remove.closest(SELECTOR.item);
    const root = remove.closest(SELECTOR.root);
    if (item instanceof HTMLElement && root instanceof HTMLElement) removeItem(root, item);
    return;
  }

  const choose = event.target.closest(SELECTOR.choose);
  if (!(choose instanceof HTMLButtonElement) || choose.disabled) return;

  const root = choose.closest(SELECTOR.root);
  const input = root ? root.querySelector(SELECTOR.input) : null;
  if (input instanceof HTMLInputElement) input.click();
}

function onChange(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.matches(SELECTOR.input)) return;

  const root = input.closest(SELECTOR.root);
  if (!(root instanceof HTMLElement) || !input.files) return;

  const selected = Array.from(input.files);
  addFiles(root, selected);
}

function allowFileDrop(event) {
  if (!event.dataTransfer) return false;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  return true;
}

function onDragOver(event) {
  const drop = dropZoneFrom(event);
  if (!drop || !allowFileDrop(event)) return;
  drop.classList.add(CLASS.dragover);
}

function onDragLeave(event) {
  const drop = dropZoneFrom(event);
  if (!drop) return;

  const related = event.relatedTarget;
  if (related instanceof Node && drop.contains(related)) return;
  drop.classList.remove(CLASS.dragover);
}

function onDrop(event) {
  const drop = dropZoneFrom(event);
  if (!drop || !allowFileDrop(event)) return;

  drop.classList.remove(CLASS.dragover);

  const root = drop.closest(SELECTOR.root);
  const files = event.dataTransfer.files;
  if (root instanceof HTMLElement && files && files.length) addFiles(root, files);
}

function beginDrag(event) {
  if (!dragState || dragState.active) return;

  const rect = dragState.item.getBoundingClientRect();
  const listRect = dragState.list.getBoundingClientRect();
  const placeholder = document.createElement('li');

  placeholder.className = CLASS.placeholder;
  placeholder.setAttribute('aria-hidden', 'true');
  placeholder.style.height = `${rect.height}px`;
  dragState.item.before(placeholder);

  dragState.placeholder = placeholder;
  dragState.offsetX = event.clientX - rect.left;
  dragState.offsetY = event.clientY - rect.top;
  dragState.active = true;

  dragState.item.classList.add(CLASS.dragging);
  dragState.item.style.position = 'absolute';
  dragState.item.style.width = `${rect.width}px`;
  dragState.item.style.left = `${rect.left - listRect.left}px`;
  dragState.item.style.top = `${rect.top - listRect.top}px`;
}

function movePlaceholder(x, y) {
  if (!dragState || !(dragState.placeholder instanceof HTMLElement)) return;

  const under = document.elementFromPoint(x, y);
  if (!(under instanceof Element)) return;

  const placeholder = dragState.placeholder;
  if (under === placeholder || placeholder.contains(under)) return;

  const over = under.closest(SELECTOR.item);
  if (!(over instanceof HTMLElement) || over === dragState.item || !dragState.list.contains(over)) return;

  const rect = over.getBoundingClientRect();
  const placeAfter = y >= rect.top && y <= rect.bottom
    ? x > rect.left + rect.width / 2
    : y > rect.top + rect.height / 2;

  if (placeAfter) {
    if (placeholder !== over.nextElementSibling) over.after(placeholder);
    return;
  }

  if (placeholder !== over.previousElementSibling) over.before(placeholder);
}

function onPointerMove(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;

  if (!dragState.active) {
    const distance = Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY);
    if (distance < DRAG_THRESHOLD) return;
    beginDrag(event);
  }

  const listRect = dragState.list.getBoundingClientRect();
  dragState.item.style.left = `${event.clientX - dragState.offsetX - listRect.left}px`;
  dragState.item.style.top = `${event.clientY - dragState.offsetY - listRect.top}px`;
  movePlaceholder(event.clientX, event.clientY);
}

function finishDrag() {
  if (!dragState) return;

  const state = dragState;
  dragState = null;

  document.removeEventListener('pointermove', onPointerMove);
  document.removeEventListener('pointerup', onPointerUp);
  document.removeEventListener('pointercancel', onPointerUp);

  if (state.active && state.placeholder instanceof HTMLElement && state.placeholder.parentNode) {
    state.placeholder.replaceWith(state.item);
  }

  state.item.classList.remove(CLASS.dragging);
  state.item.style.position = '';
  state.item.style.width = '';
  state.item.style.left = '';
  state.item.style.top = '';

  if (state.active) refresh(state.root);
}

function onPointerUp(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  finishDrag();
}

function onPointerDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (!(event.target instanceof Element)) return;

  const grip = event.target.closest(SELECTOR.grip);
  if (!(grip instanceof HTMLElement)) return;

  const item = grip.closest(SELECTOR.item);
  const root = grip.closest(SELECTOR.root);
  if (!(item instanceof HTMLElement) || !(root instanceof HTMLElement)) return;

  const list = root.querySelector(SELECTOR.list);
  if (!(list instanceof HTMLElement)) return;

  event.preventDefault();

  dragState = {
    pointerId: event.pointerId,
    item,
    list,
    root,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: 0,
    offsetY: 0,
    placeholder: null,
    active: false,
  };

  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);
  document.addEventListener('pointercancel', onPointerUp);
}

export function initMaterialsGallery() {
  if (isInitialized) return;
  isInitialized = true;

  document.querySelectorAll(SELECTOR.root).forEach((root) => {
    if (root instanceof HTMLElement) refresh(root);
  });

  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('dragenter', onDragOver);
  document.addEventListener('dragover', onDragOver);
  document.addEventListener('dragleave', onDragLeave);
  document.addEventListener('drop', onDrop);
  document.addEventListener('pointerdown', onPointerDown);
}
