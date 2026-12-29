import { initCustomScroll } from './scroll.js';

const TABLET = window.matchMedia('(max-width: 1550px)');
const MOBILE = window.matchMedia('(max-width: 991px)');

const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

let isInitialized = false;

function toISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatRu(iso) {
  const [year, month, day] = iso.split('-');
  if (!year || !month || !day) return '';
  return `${day}.${month}.${year}`;
}

function formatRange(from, to) {
  if (!from) return '';
  if (!to || to === from) return formatRu(from);
  const start = from < to ? from : to;
  const end = from < to ? to : from;
  return `${formatRu(start)} — ${formatRu(end)}`;
}

function readAvailable(datepicker) {
  const raw = datepicker.getAttribute('data-available');
  if (!raw) return null;

  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return new Set(list);
  } catch (error) {
    return null;
  }
}

function getState(datepicker) {
  const now = new Date();

  if (!datepicker.dataset.viewYear) {
    datepicker.dataset.viewYear = String(now.getFullYear());
  }

  if (datepicker.dataset.viewMonth === undefined || datepicker.dataset.viewMonth === '') {
    datepicker.dataset.viewMonth = String(now.getMonth());
  }

  return {
    year: Number(datepicker.dataset.viewYear),
    month: Number(datepicker.dataset.viewMonth),
    draftFrom: datepicker.dataset.draftFrom || '',
    draftTo: datepicker.dataset.draftTo || '',
  };
}

function updateRangeLabel(datepicker, from, to) {
  const label = datepicker.querySelector('.js-filter-date-range');
  if (!label) return;
  label.textContent = formatRange(from, to);
}

function markCurrentPeriod(datepicker, year, month) {
  datepicker.querySelectorAll('.js-filter-year-option').forEach((button) => {
    button.classList.toggle('is-current', Number(button.dataset.year) === year);
  });

  datepicker.querySelectorAll('.js-filter-month-option').forEach((button) => {
    button.classList.toggle('is-current', Number(button.dataset.month) === month);
  });
}

function renderCalendar(datepicker) {
  const grid = datepicker.querySelector('.js-filter-date-grid');
  if (!grid) return;

  const { year, month, draftFrom, draftTo } = getState(datepicker);
  const yearLabel = datepicker.querySelector('.js-filter-year-label');
  const monthLabel = datepicker.querySelector('.js-filter-month-label');

  if (yearLabel) yearLabel.textContent = String(year);
  if (monthLabel) monthLabel.textContent = MONTHS[month] || '';

  const available = readAvailable(datepicker);
  const rangeStart = draftFrom && draftTo ? (draftFrom < draftTo ? draftFrom : draftTo) : '';
  const rangeEnd = draftFrom && draftTo ? (draftFrom > draftTo ? draftFrom : draftTo) : '';
  const cursor = new Date(year, month, 1);
  const offset = (cursor.getDay() + 6) % 7;
  cursor.setDate(1 - offset);

  const cells = [];

  for (let index = 0; index < 42; index += 1) {
    const iso = toISO(cursor);
    const outside = cursor.getMonth() !== month;
    const enabled = available ? available.has(iso) : !outside;
    const classes = ['filter-datepicker__day', 'js-filter-date', 'btn-reset'];

    if (outside) classes.push('is-outside');
    if (!enabled) classes.push('disabled');
    if (rangeStart && iso >= rangeStart && iso <= rangeEnd) classes.push('is-in-range');
    if (draftFrom && iso === draftFrom) classes.push('is-start');
    if (draftTo && iso === draftTo) classes.push('is-end');

    cells.push(
      `<button type="button" class="${classes.join(' ')}" data-date="${iso}"${enabled ? '' : ' aria-disabled="true" tabindex="-1"'}><span>${cursor.getDate()}</span></button>`
    );

    cursor.setDate(cursor.getDate() + 1);
  }

  grid.innerHTML = cells.join('');
  updateRangeLabel(datepicker, draftFrom, draftTo);
  markCurrentPeriod(datepicker, year, month);
  syncDatepickerReset(datepicker);
}

function syncDraftFromApplied(datepicker) {
  const from = datepicker.querySelector('[name="date_from"]')?.value || '';
  const to = datepicker.querySelector('[name="date_to"]')?.value || '';

  if (from) datepicker.dataset.draftFrom = from;
  else delete datepicker.dataset.draftFrom;

  if (to) datepicker.dataset.draftTo = to;
  else delete datepicker.dataset.draftTo;
}

function closeMenus(scope) {
  const root = scope instanceof Element ? scope : document;

  root.querySelectorAll('.filter-datepicker__picker.active').forEach((picker) => {
    picker.classList.remove('active');
    const button = picker.querySelector('.js-filter-year, .js-filter-month');
    if (button) button.setAttribute('aria-expanded', 'false');
  });
}

function toggleMenu(button) {
  const picker = button.closest('.filter-datepicker__picker');
  const datepicker = button.closest('.js-filter-datepicker');
  if (!picker || !datepicker) return;

  const willOpen = !picker.classList.contains('active');
  closeMenus(datepicker);
  picker.classList.toggle('active', willOpen);
  button.setAttribute('aria-expanded', String(willOpen));

  if (!willOpen) return;

  const scroll = picker.querySelector('.js-custom-scroll');
  if (scroll) requestAnimationFrame(() => initCustomScroll(scroll));
}

function shiftMonth(datepicker, delta) {
  if (!datepicker) return;
  const { year, month } = getState(datepicker);
  const next = new Date(year, month + delta, 1);
  datepicker.dataset.viewYear = String(next.getFullYear());
  datepicker.dataset.viewMonth = String(next.getMonth());
  closeMenus(datepicker);
  renderCalendar(datepicker);
}

function shiftYear(datepicker, delta) {
  if (!datepicker) return;
  const { year } = getState(datepicker);
  datepicker.dataset.viewYear = String(year + delta);
  closeMenus(datepicker);
  renderCalendar(datepicker);
}

function selectDate(datepicker, iso) {
  if (!datepicker || !iso) return;

  const { draftFrom, draftTo } = getState(datepicker);

  if (!draftFrom || draftTo) {
    datepicker.dataset.draftFrom = iso;
    delete datepicker.dataset.draftTo;
  } else if (iso < draftFrom) {
    datepicker.dataset.draftTo = draftFrom;
    datepicker.dataset.draftFrom = iso;
  } else {
    datepicker.dataset.draftTo = iso;
  }

  closeMenus(datepicker);
  renderCalendar(datepicker);
}

function clearDraft(datepicker) {
  if (!datepicker) return;
  delete datepicker.dataset.draftFrom;
  delete datepicker.dataset.draftTo;
  closeMenus(datepicker);
  renderCalendar(datepicker);
}

function applyDates(datepicker) {
  if (!datepicker) return;

  const { draftFrom, draftTo } = getState(datepicker);
  const from = draftFrom;
  const to = draftTo || draftFrom;
  const fromInput = datepicker.querySelector('[name="date_from"]');
  const toInput = datepicker.querySelector('[name="date_to"]');

  if (fromInput) fromInput.value = from;
  if (toInput) toInput.value = from ? to : '';

  if (from) {
    datepicker.dataset.dateFrom = from;
    datepicker.dataset.dateTo = to;
    datepicker.dataset.draftTo = to;
  } else {
    delete datepicker.dataset.dateFrom;
    delete datepicker.dataset.dateTo;
  }

  closeDatepicker(datepicker);
  syncDatepickerReset(datepicker);
}

function syncDrill(filter) {
  if (!filter) return;
  const drilled = TABLET.matches && Boolean(
    filter.querySelector('.js-filter-dropdown.active, .js-filter-datepicker.active')
  );
  filter.classList.toggle('is-drilled', drilled);
}

function closeDropdown(dropdown, skipDrill) {
  if (!dropdown) return;
  dropdown.classList.remove('active');

  const button = dropdown.querySelector('.js-filter-dropdown-btn');
  const panel = dropdown.querySelector('.filter-dropdown__panel');
  if (button) button.setAttribute('aria-expanded', 'false');
  if (panel) panel.setAttribute('aria-hidden', 'true');
  if (!skipDrill) syncDrill(dropdown.closest('.js-filter'));
}

function closeDatepicker(datepicker, skipDrill) {
  if (!datepicker) return;
  closeMenus(datepicker);
  datepicker.classList.remove('active');

  const button = datepicker.querySelector('.js-filter-datepicker-btn');
  const panel = datepicker.querySelector('.filter-datepicker__panel');
  if (button) button.setAttribute('aria-expanded', 'false');
  if (panel) panel.setAttribute('aria-hidden', 'true');
  if (!skipDrill) syncDrill(datepicker.closest('.js-filter'));
}

function closeDrills(filter) {
  if (!filter) return;
  closeMenus(filter);
  filter.querySelectorAll('.js-filter-dropdown.active').forEach((node) => closeDropdown(node, true));
  filter.querySelectorAll('.js-filter-datepicker.active').forEach((node) => closeDatepicker(node, true));
  filter.classList.remove('is-drilled');
}

function syncInert(filter) {
  filter.toggleAttribute('inert', TABLET.matches && !filter.classList.contains('active'));
}

function syncLock() {
  const locked = MOBILE.matches && Boolean(document.querySelector('.js-filter.active'));
  document.documentElement.classList.toggle('filter-lock', locked);
  document.body.classList.toggle('filter-lock', locked);
}

function setFilterOpen(filter, isOpen) {
  if (!filter) return;

  filter.classList.toggle('active', isOpen);
  const host = filter.parentElement;

  host?.querySelectorAll('.js-filter-open').forEach((button) => {
    button.classList.toggle('active', isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
  });

  host?.classList.toggle('is-filter-open', isOpen && MOBILE.matches);

  if (!isOpen) closeDrills(filter);
  syncInert(filter);
  syncLock();
}

function toggleDropdown(dropdown) {
  if (!dropdown) return;

  const willOpen = !dropdown.classList.contains('active');
  const filter = dropdown.closest('.js-filter');

  if (willOpen && filter) {
    closeMenus(filter);
    filter.querySelectorAll('.js-filter-dropdown.active').forEach((node) => closeDropdown(node, true));
    filter.querySelectorAll('.js-filter-datepicker.active').forEach((node) => closeDatepicker(node, true));
  }

  dropdown.classList.toggle('active', willOpen);

  const button = dropdown.querySelector('.js-filter-dropdown-btn');
  const panel = dropdown.querySelector('.filter-dropdown__panel');
  if (button) button.setAttribute('aria-expanded', String(willOpen));
  if (panel) panel.setAttribute('aria-hidden', String(!willOpen));
  if (filter) syncDrill(filter);
  if (!willOpen) return;

  const scroll = dropdown.querySelector('.js-custom-scroll');
  requestAnimationFrame(() => {
    if (scroll) initCustomScroll(scroll);
    dropdown.querySelector('.js-filter-search')?.focus();
  });
}

function toggleDatepicker(datepicker) {
  if (!datepicker) return;

  const willOpen = !datepicker.classList.contains('active');
  const filter = datepicker.closest('.js-filter');

  if (willOpen && filter) {
    filter.querySelectorAll('.js-filter-dropdown.active').forEach((node) => closeDropdown(node, true));
    filter.querySelectorAll('.js-filter-datepicker.active').forEach((node) => {
      if (node !== datepicker) closeDatepicker(node, true);
    });
    syncDraftFromApplied(datepicker);
    renderCalendar(datepicker);
  } else {
    closeMenus(datepicker);
  }

  datepicker.classList.toggle('active', willOpen);

  const button = datepicker.querySelector('.js-filter-datepicker-btn');
  const panel = datepicker.querySelector('.filter-datepicker__panel');
  if (button) button.setAttribute('aria-expanded', String(willOpen));
  if (panel) panel.setAttribute('aria-hidden', String(!willOpen));
  if (filter) syncDrill(filter);
}

function updateBadge(dropdown) {
  if (!dropdown) return;

  const isMulti = dropdown.classList.contains('filter-dropdown--multi');
  const count = dropdown.querySelectorAll(
    isMulti ? 'input[type="checkbox"]:checked' : 'input[type="radio"]:checked'
  ).length;
  const badge = dropdown.querySelector('.js-filter-badge');
  const clear = dropdown.querySelector('.js-filter-clear');

  if (badge) {
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count === 0);
  }

  if (clear) clear.classList.toggle('hidden', count === 0);
  dropdown.classList.toggle('has-value', count > 0);
  syncOpenClear(dropdown.closest('.js-filter'));
}

function clearDropdown(dropdown) {
  if (!dropdown) return;

  dropdown.querySelectorAll('input[type="checkbox"], input[type="radio"]').forEach((input) => {
    input.checked = false;
  });

  updateBadge(dropdown);
}

function syncDatepickerReset(datepicker) {
  if (!datepicker) return;

  const appliedFrom = datepicker.querySelector('[name="date_from"]')?.value || '';
  const draftFrom = datepicker.dataset.draftFrom || '';
  const hasValue = Boolean(appliedFrom || draftFrom);
  const reset = datepicker.querySelector('.js-filter-datepicker-reset');

  if (reset) reset.classList.toggle('hidden', !hasValue);
  datepicker.classList.toggle('has-value', hasValue);
  syncOpenClear(datepicker.closest('.js-filter'));
}

function clearDatepicker(datepicker) {
  if (!datepicker) return;

  delete datepicker.dataset.draftFrom;
  delete datepicker.dataset.draftTo;
  delete datepicker.dataset.dateFrom;
  delete datepicker.dataset.dateTo;

  const fromInput = datepicker.querySelector('[name="date_from"]');
  const toInput = datepicker.querySelector('[name="date_to"]');
  if (fromInput) fromInput.value = '';
  if (toInput) toInput.value = '';

  closeMenus(datepicker);
  renderCalendar(datepicker);
}

function filterOptions(input) {
  const dropdown = input.closest('.js-filter-dropdown');
  if (!dropdown) return;

  const query = input.value.trim().toLowerCase();

  dropdown.querySelectorAll('.filter-dropdown__option').forEach((option) => {
    const text = option.textContent.toLowerCase();
    option.classList.toggle('is-hidden', query !== '' && !text.includes(query));
  });

  const scroll = dropdown.querySelector('.js-custom-scroll');
  if (scroll) initCustomScroll(scroll);
}

function clearFilterValues(filter) {
  if (!filter) return;

  if (typeof filter.reset === 'function') filter.reset();

  filter.querySelectorAll('.js-filter-search').forEach((input) => {
    input.value = '';
  });

  filter.querySelectorAll('.filter-dropdown__option.is-hidden').forEach((option) => {
    option.classList.remove('is-hidden');
  });

  filter.querySelectorAll('.js-filter-dropdown').forEach(updateBadge);

  filter.querySelectorAll('.js-filter-datepicker').forEach((datepicker) => {
    delete datepicker.dataset.draftFrom;
    delete datepicker.dataset.draftTo;
    delete datepicker.dataset.dateFrom;
    delete datepicker.dataset.dateTo;

    const fromInput = datepicker.querySelector('[name="date_from"]');
    const toInput = datepicker.querySelector('[name="date_to"]');
    if (fromInput) fromInput.value = '';
    if (toInput) toInput.value = '';

    renderCalendar(datepicker);
  });

  syncOpenClear(filter);
}

function resolveFilter(node) {
  if (!(node instanceof Element)) return null;

  return node.closest('.js-filter')
    || node.closest('.board-listing__left')?.querySelector('.js-filter')
    || null;
}

function filterHasValues(filter) {
  if (filter.querySelector('.js-filter-option:checked')) return true;

  const dateFrom = filter.querySelector('[name="date_from"]')?.value || '';
  const dateTo = filter.querySelector('[name="date_to"]')?.value || '';
  if (dateFrom || dateTo) return true;

  return Array.from(filter.querySelectorAll('.filter__input')).some((input) => input.value.trim() !== '');
}

function syncOpenClear(filter) {
  if (!filter) return;

  const wrap = filter.parentElement?.querySelector('.filter-open-wrap');
  if (!wrap) return;

  const hasValue = filterHasValues(filter);
  wrap.classList.toggle('has-value', hasValue);
  wrap.querySelector('.filter-open__clear')?.classList.toggle('hidden', !hasValue);
}

function refreshNode(node) {
  if (!(node instanceof HTMLElement)) return;

  if (node.matches('.js-filter-dropdown')) updateBadge(node);

  if (node.matches('.js-filter-datepicker')) {
    syncDraftFromApplied(node);
    renderCalendar(node);
  }

  if (!node.matches('.js-filter')) return;

  node.querySelectorAll('.js-filter-dropdown').forEach(updateBadge);
  node.querySelectorAll('.js-filter-datepicker').forEach((datepicker) => {
    syncDraftFromApplied(datepicker);
    renderCalendar(datepicker);
  });
  node.querySelectorAll('.js-custom-scroll').forEach((scroll) => initCustomScroll(scroll));
  syncInert(node);
}

function watchFilters() {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;

        if (node.matches('.js-filter, .js-filter-datepicker, .js-filter-dropdown')) {
          refreshNode(node);
        }

        node.querySelectorAll('.js-filter, .js-filter-datepicker, .js-filter-dropdown').forEach(refreshNode);
      });
    });
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function onBreakpoint() {
  document.querySelectorAll('.js-filter').forEach((filter) => {
    closeDrills(filter);
    setFilterOpen(filter, false);
  });
}

function isAmountInput(input) {
  return input.classList.contains('filter__input');
}

function keepDigits(input) {
  const raw = input.value;
  const cleaned = raw.replace(/\D/g, '');
  if (cleaned === raw) return;

  const caret = input.selectionStart ?? raw.length;
  const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').length;
  input.value = cleaned;
  input.setSelectionRange(digitsBeforeCaret, digitsBeforeCaret);
}

function onBeforeInput(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !isAmountInput(input)) return;
  if (event.inputType !== 'insertText' && event.inputType !== 'insertCompositionText') return;
  if (event.data && /\D/.test(event.data)) event.preventDefault();
}

function onInput(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  if (isAmountInput(input)) {
    keepDigits(input);
    syncOpenClear(input.closest('.js-filter'));
  }
  if (!input.classList.contains('js-filter-search')) return;
  filterOptions(input);
}

function onChange(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (!input.classList.contains('js-filter-option')) return;

  const dropdown = input.closest('.js-filter-dropdown');
  if (!dropdown) return;

  updateBadge(dropdown);
  if (input.type === 'radio') closeDropdown(dropdown);
}

function onKeydown(event) {
  const target = event.target;

  if (event.key === 'Enter' && target instanceof Element && target.closest('.js-filter-search, .filter__input')) {
    event.preventDefault();
    return;
  }

  if (event.key !== 'Escape') return;

  const menu = document.querySelector('.filter-datepicker__picker.active');
  if (menu) {
    closeMenus(menu.closest('.js-filter-datepicker') || document);
    return;
  }

  const popup = document.querySelector('.js-filter-dropdown.active, .js-filter-datepicker.active');
  if (popup) {
    if (popup.classList.contains('js-filter-datepicker')) closeDatepicker(popup);
    else closeDropdown(popup);
    return;
  }

  const filter = document.querySelector('.js-filter.active');
  if (filter && TABLET.matches) setFilterOpen(filter, false);
}

function onClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const clearAllButton = target.closest('.js-filter-clear-all');
  if (clearAllButton) {
    event.preventDefault();
    clearFilterValues(resolveFilter(clearAllButton));
    return;
  }

  const openButton = target.closest('.js-filter-open');
  if (openButton) {
    const filter = resolveFilter(openButton);
    if (!filter) return;

    const willOpen = !filter.classList.contains('active');
    setFilterOpen(filter, willOpen);

    if (willOpen && MOBILE.matches) {
      filter.querySelector('.js-filter-close')?.focus();
    }
    return;
  }

  const closeButton = target.closest('.js-filter-close');
  if (closeButton) {
    const filter = closeButton.closest('.js-filter');
    const opener = filter?.parentElement?.querySelector('.js-filter-open');
    setFilterOpen(filter, false);
    opener?.focus();
    return;
  }

  const backButton = target.closest('.js-filter-back');
  if (backButton) {
    closeDrills(backButton.closest('.js-filter'));
    return;
  }

  const clearButton = target.closest('.js-filter-clear');
  if (clearButton) {
    event.preventDefault();
    clearDropdown(clearButton.closest('.js-filter-dropdown'));
    return;
  }

  const datepickerReset = target.closest('.js-filter-datepicker-reset');
  if (datepickerReset) {
    event.preventDefault();
    clearDatepicker(datepickerReset.closest('.js-filter-datepicker'));
    return;
  }

  const yearOption = target.closest('.js-filter-year-option');
  if (yearOption) {
    const datepicker = yearOption.closest('.js-filter-datepicker');
    if (!datepicker) return;
    datepicker.dataset.viewYear = yearOption.dataset.year || datepicker.dataset.viewYear;
    closeMenus(datepicker);
    renderCalendar(datepicker);
    return;
  }

  const monthOption = target.closest('.js-filter-month-option');
  if (monthOption) {
    const datepicker = monthOption.closest('.js-filter-datepicker');
    if (!datepicker) return;
    datepicker.dataset.viewMonth = monthOption.dataset.month || '0';
    closeMenus(datepicker);
    renderCalendar(datepicker);
    return;
  }

  const yearPrev = target.closest('.js-filter-year-prev');
  if (yearPrev) {
    shiftYear(yearPrev.closest('.js-filter-datepicker'), -1);
    return;
  }

  const yearNext = target.closest('.js-filter-year-next');
  if (yearNext) {
    shiftYear(yearNext.closest('.js-filter-datepicker'), 1);
    return;
  }

  const monthPrev = target.closest('.js-filter-month-prev');
  if (monthPrev) {
    shiftMonth(monthPrev.closest('.js-filter-datepicker'), -1);
    return;
  }

  const monthNext = target.closest('.js-filter-month-next');
  if (monthNext) {
    shiftMonth(monthNext.closest('.js-filter-datepicker'), 1);
    return;
  }

  const yearButton = target.closest('.js-filter-year');
  if (yearButton) {
    toggleMenu(yearButton);
    return;
  }

  const monthButton = target.closest('.js-filter-month');
  if (monthButton) {
    toggleMenu(monthButton);
    return;
  }

  const day = target.closest('.js-filter-date');
  if (day) {
    if (!day.classList.contains('disabled')) {
      selectDate(day.closest('.js-filter-datepicker'), day.getAttribute('data-date'));
    }
    return;
  }

  const dateClear = target.closest('.js-filter-date-clear');
  if (dateClear) {
    clearDraft(dateClear.closest('.js-filter-datepicker'));
    return;
  }

  const dateApply = target.closest('.js-filter-date-apply');
  if (dateApply) {
    applyDates(dateApply.closest('.js-filter-datepicker'));
    return;
  }

  const dateButton = target.closest('.js-filter-datepicker-btn');
  if (dateButton) {
    toggleDatepicker(dateButton.closest('.js-filter-datepicker'));
    return;
  }

  const dropdownButton = target.closest('.js-filter-dropdown-btn');
  if (dropdownButton) {
    toggleDropdown(dropdownButton.closest('.js-filter-dropdown'));
    return;
  }

  const option = target.closest('.filter-dropdown__option');
  if (option) {
    const input = option.querySelector('.js-filter-option');
    if (input instanceof HTMLInputElement && input.type === 'radio' && input.checked) {
      closeDropdown(option.closest('.js-filter-dropdown'));
    }
    return;
  }

  if (!target.closest('.filter-datepicker__picker')) {
    closeMenus(document);
  }

  if (!target.closest('.js-filter-dropdown') && !target.closest('.js-filter-datepicker')) {
    document.querySelectorAll('.js-filter-dropdown.active').forEach((node) => closeDropdown(node, true));
    document.querySelectorAll('.js-filter-datepicker.active').forEach((node) => closeDatepicker(node, true));
    document.querySelectorAll('.js-filter').forEach(syncDrill);
  }

  if (TABLET.matches && !target.closest('.js-filter') && !target.closest('.js-filter-open')) {
    document.querySelectorAll('.js-filter.active').forEach((filter) => setFilterOpen(filter, false));
  }
}

export function initFilter() {
  if (isInitialized) return;
  isInitialized = true;

  document.addEventListener('click', onClick);
  document.addEventListener('beforeinput', onBeforeInput);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKeydown);
  TABLET.addEventListener('change', onBreakpoint);
  MOBILE.addEventListener('change', onBreakpoint);

  document.querySelectorAll('.js-filter').forEach(refreshNode);
  watchFilters();
}
