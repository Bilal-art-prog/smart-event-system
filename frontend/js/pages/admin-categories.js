(function () {
  'use strict';

  SmartEventsAdmin.boot(async function () {
    var body = document.getElementById('categoriesTableBody');
    var form = document.getElementById('categoryForm');
    var alertEl = document.getElementById('categoryAlert');
    var submitBtn = document.getElementById('categorySubmitBtn');
    var cancelBtn = document.getElementById('categoryCancelBtn');
    var idInput = document.getElementById('categoryId');
    var nameInput = document.getElementById('categoryName');
    var descInput = document.getElementById('categoryDescription');
    var imageInput = document.getElementById('categoryImage');
    var formTitle = document.getElementById('categoryFormTitle');

    function resetForm() {
      idInput.value = '';
      form.reset();
      formTitle.textContent = 'Create category';
      submitBtn.textContent = 'Save category';
      cancelBtn.hidden = true;
      AdminUI.clearFieldError(nameInput, document.getElementById('categoryNameError'));
    }

    var categoryCache = {};

    async function loadCategories() {
      AdminUI.tableLoading(body, 4);
      try {
        var rows = await AdminAPI.listCategories();
        categoryCache = {};
        rows.forEach(function (row) { categoryCache[row.id] = row; });
        if (!rows.length) {
          AdminUI.tableEmpty(body, 4, 'No categories yet. Create one to start publishing events.');
          return;
        }
        body.innerHTML = rows.map(function (row) {
          return (
            '<tr>' +
              '<td><strong>' + EventUI.escapeHtml(row.name) + '</strong></td>' +
              '<td>' + EventUI.escapeHtml(row.description || '—') + '</td>' +
              '<td>' + EventUI.escapeHtml(row.image_url || '—') + '</td>' +
              '<td><div class="admin-actions">' +
                '<button type="button" class="admin-btn-sm" data-edit-id="' + EventUI.escapeHtml(row.id) + '">Edit</button>' +
                '<button type="button" class="admin-btn-sm danger" data-delete="' + EventUI.escapeHtml(row.id) + '" data-title="' + EventUI.escapeHtml(row.name) + '">Delete</button>' +
              '</div></td>' +
            '</tr>'
          );
        }).join('');
      } catch (err) {
        AdminUI.tableError(body, 4, err.message);
      }
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      AdminUI.hideAlert(alertEl);
      AdminUI.clearFieldError(nameInput, document.getElementById('categoryNameError'));

      var name = nameInput.value.trim();
      if (name.length < 2) {
        AdminUI.setFieldError(nameInput, document.getElementById('categoryNameError'), 'Name must be at least 2 characters.');
        return;
      }

      var payload = {
        name: name,
        description: descInput.value.trim() || null,
        image_url: imageInput.value.trim() || null
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving…';
      try {
        if (idInput.value) {
          await AdminAPI.updateCategory(idInput.value, payload);
          AdminUI.showAlert(alertEl, 'Category updated.', 'success');
        } else {
          await AdminAPI.createCategory(payload);
          AdminUI.showAlert(alertEl, 'Category created.', 'success');
        }
        resetForm();
        await loadCategories();
      } catch (err) {
        AdminUI.showAlert(alertEl, err.message || 'Could not save category.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = idInput.value ? 'Update category' : 'Save category';
      }
    });

    cancelBtn.addEventListener('click', resetForm);

    body.addEventListener('click', async function (event) {
      var editBtn = event.target.closest('[data-edit-id]');
      var deleteBtn = event.target.closest('[data-delete]');

      if (editBtn) {
        var row = categoryCache[editBtn.getAttribute('data-edit-id')];
        if (!row) return;
        idInput.value = row.id;
        nameInput.value = row.name || '';
        descInput.value = row.description || '';
        imageInput.value = row.image_url || '';
        formTitle.textContent = 'Edit category';
        submitBtn.textContent = 'Update category';
        cancelBtn.hidden = false;
        nameInput.focus();
        return;
      }

      if (!deleteBtn) return;
      var title = deleteBtn.getAttribute('data-title') || 'this category';
      if (!window.confirm('Delete "' + title + '"? Events in this category will keep their listing but lose the category link.')) return;

      deleteBtn.disabled = true;
      try {
        await AdminAPI.deleteCategory(deleteBtn.getAttribute('data-delete'));
        AdminUI.showAlert(alertEl, 'Category deleted.', 'success');
        resetForm();
        await loadCategories();
      } catch (err) {
        AdminUI.showAlert(alertEl, err.message || 'Could not delete this category.', 'error');
        deleteBtn.disabled = false;
      }
    });

    await loadCategories();
  });
})();
