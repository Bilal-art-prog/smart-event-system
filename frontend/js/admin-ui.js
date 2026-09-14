(function (global) {
  'use strict';

  function showAlert(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.classList.remove('error', 'success', 'active');
    el.classList.add(type === 'success' ? 'success' : 'error', 'active');
  }

  function hideAlert(el) {
    if (!el) return;
    el.textContent = '';
    el.classList.remove('active', 'error', 'success');
  }

  function setFieldError(input, errorEl, message) {
    if (input) {
      input.classList.add('is-invalid');
    }
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('active');
    }
  }

  function clearFieldError(input, errorEl) {
    if (input) input.classList.remove('is-invalid');
    if (errorEl) errorEl.classList.remove('active');
  }

  function tableLoading(bodyEl, cols) {
    bodyEl.innerHTML = '<tr><td colspan="' + cols + '" class="admin-empty">Loading…</td></tr>';
  }

  function tableEmpty(bodyEl, cols, message) {
    bodyEl.innerHTML = '<tr><td colspan="' + cols + '" class="admin-empty">' + EventUI.escapeHtml(message) + '</td></tr>';
  }

  function tableError(bodyEl, cols, message) {
    bodyEl.innerHTML = '<tr><td colspan="' + cols + '" class="admin-empty">' + EventUI.escapeHtml(message || 'Could not load data.') + '</td></tr>';
  }

  global.AdminUI = {
    showAlert,
    hideAlert,
    setFieldError,
    clearFieldError,
    tableLoading,
    tableEmpty,
    tableError
  };
})(window);
