const initFormValidation = (function () {
  let listenersInited = false;
  let sendReactionTimer = null;

  const MAX_FILE_SIZE = 5 * 1024 * 1024;
  const INVALID_DATA_MESSAGE = 'Некорректные данные!';

  function applyPhoneMask($el) {
    if ($el.data('phone-mask-ready')) return;
    $el.inputmask('+7 (999) 999-99-99');
    $el.data('phone-mask-ready', true);
  }

  function initPhoneMasks() {
    $('.js-phone-mask').each(function () {
      applyPhoneMask($(this));
    });
  }

  function getErrorMessage($input) {
    return $input.next('.error-message');
  }

  function rememberDefaultMessage($errorText) {
    if ($errorText.length && !$errorText.data('default-text')) {
      $errorText.data('default-text', $errorText.text());
    }
  }

  function setError($input, message) {
    $input.addClass('error');

    const $errorText = getErrorMessage($input);
    if (!$errorText.length) return;

    rememberDefaultMessage($errorText);
    $errorText.text(message || $errorText.data('default-text'));
  }

  function clearError($input) {
    $input.removeClass('error');

    const $errorText = getErrorMessage($input);
    if (!$errorText.length) return;

    const defaultText = $errorText.data('default-text');
    if (defaultText) {
      $errorText.text(defaultText);
    }
  }

  function phoneDigits(value) {
    return String(value).replace(/\D+/g, '');
  }

  function isPhoneEmpty(value) {
    const digits = phoneDigits(value);
    return digits.length === 0 || digits === '7';
  }

  function isSingleFileInput($input) {
    return $input.hasClass('js-file-one');
  }

  function getAllowedExtensions($input) {
    if ($input.hasClass('js-file-img')) {
      return ['pdf', 'jpg', 'jpeg', 'png'];
    }
    if ($input.hasClass('js-file-doc')) {
      return ['pdf', 'doc', 'docx'];
    }
    return ['pdf', 'jpg', 'jpeg', 'png'];
  }

  function getFileParent($input) {
    return $input.closest('.input-type-file');
  }

  function renderFileList($parent, input) {
    $parent.find('.input-type-file__files').remove();

    const files = Array.from(input.files || []);

    if (!files.length) {
      $parent.removeClass('file-selected');
      return;
    }

    const $filesBlock = $('<div class="input-type-file__files"></div>');

    files.forEach((file, index) => {
      const $fileItem = $(`
        <div class="input-type-file__item" data-index="${index}">
          <span class="input-type-file__name"></span>
          <button type="button" class="input-type-file__remove btn-reset" aria-label="Удалить файл">
            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M4.65002 4.65039L8.65002 0.650391M4.65002 4.65039L0.650025 8.65039M4.65002 4.65039L8.65002 8.65039M4.65002 4.65039L0.650025 0.65039" stroke="white" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
      `);
      $fileItem.find('.input-type-file__name').text(file.name);
      $filesBlock.append($fileItem);
    });

    const $insertAfter = $parent.find('.input-type-file__desc').last();
    if ($insertAfter.length) {
      $insertAfter.after($filesBlock);
    } else {
      $parent.append($filesBlock);
    }

    $parent.addClass('file-selected');
  }

  function restoreStoredFiles(input) {
    const stored = input._files || [];
    if (!stored.length) {
      input.value = '';
      return;
    }

    const restore = new DataTransfer();
    stored.forEach((file) => restore.items.add(file));
    input.files = restore.files;
  }

  function validateAndMergeFiles(input, $input) {
    const allowedExtensions = getAllowedExtensions($input);
    const newFiles = Array.from(input.files || []);
    if (!newFiles.length) return true;

    const isSingleFile = isSingleFileInput($input);
    const existingFiles = isSingleFile ? [] : (input._files || []);
    const filesToProcess = isSingleFile ? [newFiles[0]] : [...existingFiles, ...newFiles];
    const dt = new DataTransfer();
    let hasError = false;

    filesToProcess.forEach((file) => {
      const extension = file.name.split('.').pop()?.toLowerCase() || '';

      if (!allowedExtensions.includes(extension) || file.size > MAX_FILE_SIZE) {
        hasError = true;
        return;
      }

      dt.items.add(file);
    });

    if (hasError || dt.files.length === 0) {
      $input.addClass('error');
      if (isSingleFile) {
        restoreStoredFiles(input);
      } else {
        input.value = '';
      }
      return false;
    }

    clearError($input);
    input.files = dt.files;
    input._files = Array.from(dt.files);
    return true;
  }

  function validateForm($form) {
    let errors = 0;
    const requireds = $form.find('.required');

    requireds.each(function () {
      clearError($(this));
    });

    requireds.each(function (idx, input) {
      const $input = $(input);
      const val = $input.val();
      const type = input.type;

      if (type === 'checkbox' && $input.hasClass('required-checkbox')) {
        if (!input.checked) {
          $input.addClass('error');
          errors++;
        }
        return;
      }

      if (type === 'radio' && $input.hasClass('required-radio')) {
        const name = input.name;
        const isRadioChecked = $form.find(`input[name="${name}"]:checked`).length > 0;
        if (!isRadioChecked) {
          $form.find(`input[name="${name}"]`).addClass('error');
          errors++;
        }
        return;
      }

      if (type === 'file') {
        if (!input.files?.length) {
          $input.addClass('error');
          errors++;
        }
        return;
      }

      if (
        typeof val === 'undefined'
        || (typeof val === 'string' && val.trim().length === 0)
        || (Array.isArray(val) && val.length === 0)
      ) {
        setError($input);
        errors++;
        return;
      }

      const valString = typeof val === 'string'
        ? val
        : (Array.isArray(val) ? val.join(',') : String(val));

      if ($input.hasClass('required-phone')) {
        if (isPhoneEmpty(valString)) {
          setError($input);
          errors++;
          return;
        }

        if (phoneDigits(valString).length < 11) {
          setError($input, INVALID_DATA_MESSAGE);
          errors++;
          return;
        }
      }

      if ($input.hasClass('required-mail') || $input.hasClass('required-email')) {
        const emailReg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailReg.test(valString.trim())) {
          setError($input, INVALID_DATA_MESSAGE);
          errors++;
          return;
        }
      }

      if ($input.hasClass('required-evaluation')) {
        if (!/^[1-5]$/.test(valString.trim())) {
          setError($input, INVALID_DATA_MESSAGE);
          errors++;
        }
      }
    });

    return errors;
  }

  function showSendReaction() {
    if (sendReactionTimer) {
      clearTimeout(sendReactionTimer);
    }

    $('.modal').removeClass('show');
    $('#successfully').addClass('show');

    sendReactionTimer = setTimeout(function () {
      $('#successfully').removeClass('show');
      sendReactionTimer = null;
    }, 5000);
  }

  function isBitrixRegisterForm(form) {
    return form.name === 'regform' || !!form.closest('#register-ajax');
  }

  function disableNativeValidation(root) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    scope.querySelectorAll('form.js-form').forEach((form) => {
      form.noValidate = true;
    });
  }

  // Фаза capture на document срабатывает раньше всплытия до #register-ajax,
  // где Битрикс уже отправляет fetch. Ошибки останавливают событие,
  // успешная регистрация пропускается дальше в AJAX-обработчик.
  function onJsFormSubmit(event) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.classList.contains('js-form')) return;

    if (validateForm($(form)) > 0) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (isBitrixRegisterForm(form)) return;

    showSendReaction();
  }

  function bindListeners() {
    const doc = $(document);

    doc.on('focusin', '.js-phone-mask', function () {
      applyPhoneMask($(this));
    });

    doc.on('change', '.js-file', function () {
      const input = this;
      const $input = $(this);
      const $parent = getFileParent($input);

      if (!validateAndMergeFiles(input, $input)) return;

      renderFileList($parent, input);
    });

    doc.on('click', '.input-type-file__remove', function () {
      const $item = $(this).closest('.input-type-file__item');
      const indexToRemove = $item.data('index');
      const $parent = $(this).closest('.input-type-file');
      const input = $parent.find('.js-file')[0];

      if (!input) return;

      const dt = new DataTransfer();
      const files = input._files || [];

      files.forEach((file, index) => {
        if (index !== indexToRemove) {
          dt.items.add(file);
        }
      });

      input.files = dt.files;
      input._files = Array.from(dt.files);
      clearError($(input));

      renderFileList($parent, input);
    });

    document.addEventListener('submit', onJsFormSubmit, true);

    document.addEventListener('focusin', (event) => {
      if (!(event.target instanceof Element)) return;
      const form = event.target.closest('form.js-form');
      if (form) form.noValidate = true;
    }, true);

    document.addEventListener('register:updated', (event) => {
      disableNativeValidation(event.detail && event.detail.container);
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => disableNativeValidation(document));
    } else {
      disableNativeValidation(document);
    }

    doc.on('change', '.required-checkbox', function () {
      if (this.checked) {
        $(this).removeClass('error');
      }
    });

    doc.on('change', '.required-radio', function () {
      const name = this.name;
      $(`input[name="${name}"]`).removeClass('error');
    });

    doc.on('focus', '.required', function () {
      clearError($(this));
    });

    doc.on('input', '.required', function () {
      clearError($(this));
    });

    doc.on('change', 'select.required', function () {
      clearError($(this));
    });
  }

  return function initFormValidation() {
    if (!listenersInited) {
      listenersInited = true;
      bindListeners();
    }

    initPhoneMasks();
  };
})();

export { initFormValidation };
