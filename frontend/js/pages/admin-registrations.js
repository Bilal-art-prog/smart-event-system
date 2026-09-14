(function () {
  'use strict';

  var STATUSES = ['pending', 'confirmed', 'waitlisted', 'cancelled'];

  SmartEventsAdmin.boot(async function () {
    var body = document.getElementById('registrationsTableBody');
    var alertEl = document.getElementById('registrationsAlert');

    function statusSelect(id, current) {
      return (
        '<select class="admin-select" data-status-id="' + EventUI.escapeHtml(id) + '">' +
          STATUSES.map(function (status) {
            var selected = status === current ? ' selected' : '';
            return '<option value="' + status + '"' + selected + '>' + status + '</option>';
          }).join('') +
        '</select>'
      );
    }

    async function loadRegistrations() {
      AdminUI.tableLoading(body, 5);
      try {
        var rows = await AdminAPI.listRegistrations();
        if (!rows.length) {
          AdminUI.tableEmpty(body, 5, 'No registrations yet.');
          return;
        }

        body.innerHTML = rows.map(function (row) {
          var attendee = (row.profiles && (row.profiles.full_name || row.profiles.email)) || 'Attendee';
          var email = (row.profiles && row.profiles.email) || '';
          var eventTitle = (row.events && row.events.title) || 'Event';
          var when = row.registration_date
            ? new Date(row.registration_date).toLocaleString()
            : '—';
          return (
            '<tr>' +
              '<td><strong>' + EventUI.escapeHtml(attendee) + '</strong><br><small>' + EventUI.escapeHtml(email) + '</small></td>' +
              '<td>' + EventUI.escapeHtml(eventTitle) + '</td>' +
              '<td>' + EventUI.escapeHtml(when) + '</td>' +
              '<td><span class="admin-badge">' + EventUI.escapeHtml(row.status || 'pending') + '</span></td>' +
              '<td>' + statusSelect(row.id, row.status) + '</td>' +
            '</tr>'
          );
        }).join('');
      } catch (err) {
        AdminUI.tableError(body, 5, err.message || 'Could not load registrations.');
      }
    }

    body.addEventListener('change', async function (event) {
      var select = event.target.closest('[data-status-id]');
      if (!select) return;
      var previous = select.getAttribute('data-previous') || select.value;
      select.disabled = true;
      try {
        await AdminAPI.updateRegistrationStatus(select.getAttribute('data-status-id'), select.value);
        AdminUI.showAlert(alertEl, 'Registration status updated.', 'success');
        await loadRegistrations();
      } catch (err) {
        select.value = previous;
        AdminUI.showAlert(alertEl, err.message || 'Could not update status. Run backend/database/admin-policies.sql if this persists.', 'error');
      } finally {
        select.disabled = false;
      }
    });

    body.addEventListener('focusin', function (event) {
      var select = event.target.closest('[data-status-id]');
      if (select) select.setAttribute('data-previous', select.value);
    });

    await loadRegistrations();
  });
})();
