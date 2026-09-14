(function () {
  'use strict';

  SmartEventsAdmin.boot(async function () {
    var form = document.getElementById('eventForm');
    var alertEl = document.getElementById('eventAlert');
    var submitBtn = document.getElementById('eventSubmitBtn');
    var pageTitle = document.getElementById('eventPageTitle');
    var pageSub = document.getElementById('eventPageSub');
    var categorySelect = document.getElementById('eventCategory');
    var editId = new URLSearchParams(window.location.search).get('id');
    var isEdit = Boolean(editId);

    var fields = {
      title: document.getElementById('eventTitle'),
      description: document.getElementById('eventDescription'),
      category_id: categorySelect,
      date: document.getElementById('eventDate'),
      time: document.getElementById('eventTime'),
      location: document.getElementById('eventLocation'),
      organizer: document.getElementById('eventOrganizer'),
      capacity: document.getElementById('eventCapacity'),
      image_url: document.getElementById('eventImage')
    };

    if (isEdit) {
      pageTitle.textContent = 'Edit Event';
      pageSub.textContent = 'Update listing details and save changes.';
      submitBtn.textContent = 'Update Event';
    }

    function validate() {
      var ok = true;
      Object.keys(fields).forEach(function (key) {
        AdminUI.clearFieldError(fields[key], document.getElementById(key + 'Error'));
      });

      if (!fields.title.value.trim() || fields.title.value.trim().length < 3) {
        AdminUI.setFieldError(fields.title, document.getElementById('titleError'), 'Title must be at least 3 characters.');
        ok = false;
      }
      if (!fields.category_id.value) {
        AdminUI.setFieldError(fields.category_id, document.getElementById('categoryError'), 'Please select a category.');
        ok = false;
      }
      if (!fields.date.value) {
        AdminUI.setFieldError(fields.date, document.getElementById('dateError'), 'Date is required.');
        ok = false;
      } else if (!isEdit && fields.date.value < new Date().toISOString().slice(0, 10)) {
        AdminUI.setFieldError(fields.date, document.getElementById('dateError'), 'Date cannot be in the past.');
        ok = false;
      }
      if (!fields.time.value) {
        AdminUI.setFieldError(fields.time, document.getElementById('timeError'), 'Time is required.');
        ok = false;
      }
      if (!fields.location.value.trim() || fields.location.value.trim().length < 2) {
        AdminUI.setFieldError(fields.location, document.getElementById('locationError'), 'Location is required.');
        ok = false;
      }
      if (!fields.organizer.value.trim() || fields.organizer.value.trim().length < 2) {
        AdminUI.setFieldError(fields.organizer, document.getElementById('organizerError'), 'Organizer is required.');
        ok = false;
      }
      var capacity = Number(fields.capacity.value);
      if (!capacity || capacity < 1) {
        AdminUI.setFieldError(fields.capacity, document.getElementById('capacityError'), 'Capacity must be at least 1.');
        ok = false;
      }
      return ok;
    }

    function payload() {
      var image = fields.image_url.value.trim();
      return {
        title: fields.title.value.trim(),
        description: fields.description.value.trim() || null,
        category_id: fields.category_id.value,
        date: fields.date.value,
        time: fields.time.value + (fields.time.value.length === 5 ? ':00' : ''),
        location: fields.location.value.trim(),
        organizer: fields.organizer.value.trim(),
        capacity: Number(fields.capacity.value),
        image_url: image || null
      };
    }

    try {
      var categories = await AdminAPI.listCategories();
      categorySelect.innerHTML = '<option value="">Select a category</option>' + categories.map(function (cat) {
        return '<option value="' + EventUI.escapeHtml(cat.id) + '">' + EventUI.escapeHtml(cat.name) + '</option>';
      }).join('');

      if (!categories.length) {
        AdminUI.showAlert(alertEl, 'Create a category before adding events.', 'error');
      }
    } catch (err) {
      AdminUI.showAlert(alertEl, err.message || 'Could not load categories.', 'error');
    }

    if (isEdit) {
      try {
        var event = await AdminAPI.getEvent(editId);
        if (!event) {
          AdminUI.showAlert(alertEl, 'This event was not found.', 'error');
          submitBtn.disabled = true;
          return;
        }
        fields.title.value = event.title || '';
        fields.description.value = event.description || '';
        fields.category_id.value = event.category_id || '';
        fields.date.value = event.date || '';
        fields.time.value = event.time ? String(event.time).slice(0, 5) : '';
        fields.location.value = event.location || '';
        fields.organizer.value = event.organizer || '';
        fields.capacity.value = event.capacity || '';
        fields.image_url.value = event.image_url || '';
      } catch (err) {
        AdminUI.showAlert(alertEl, err.message || 'Could not load this event.', 'error');
        submitBtn.disabled = true;
        return;
      }
    }

    form.addEventListener('submit', async function (evt) {
      evt.preventDefault();
      AdminUI.hideAlert(alertEl);
      if (!validate()) {
        AdminUI.showAlert(alertEl, 'Please fix the highlighted fields.', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = isEdit ? 'Updating…' : 'Saving…';

      try {
        if (isEdit) {
          await AdminAPI.updateEvent(editId, payload());
          AdminUI.showAlert(alertEl, 'Event updated successfully.', 'success');
        } else {
          await AdminAPI.createEvent(payload());
          AdminUI.showAlert(alertEl, 'Event created successfully.', 'success');
          form.reset();
        }
      } catch (err) {
        AdminUI.showAlert(alertEl, err.message || 'Could not save this event.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = isEdit ? 'Update Event' : 'Save Event';
      }
    });
  });
})();
