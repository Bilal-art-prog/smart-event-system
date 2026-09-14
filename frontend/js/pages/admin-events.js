(function () {
  'use strict';

  function formatDate(dateStr) {
    return EventUI.formatEventDate(dateStr).full;
  }

  SmartEventsAdmin.boot(async function () {
    const body = document.getElementById('eventsTableBody');
    const alertEl = document.getElementById('eventsAlert');

    async function loadEvents() {
      AdminUI.tableLoading(body, 6);
      try {
        const events = await AdminAPI.listEvents();
        if (!events.length) {
          AdminUI.tableEmpty(body, 6, 'No events yet. Create your first event.');
          return;
        }

        body.innerHTML = events.map(function (event) {
          var category = (event.categories && event.categories.name) || '—';
          return (
            '<tr>' +
              '<td><strong>' + EventUI.escapeHtml(event.title) + '</strong></td>' +
              '<td>' + EventUI.escapeHtml(category) + '</td>' +
              '<td>' + EventUI.escapeHtml(formatDate(event.date)) + '<br><small>' + EventUI.escapeHtml(EventUI.formatEventTime(event.time)) + '</small></td>' +
              '<td>' + EventUI.escapeHtml(event.location || '—') + '</td>' +
              '<td>' + EventUI.escapeHtml(String(event.capacity || '—')) + '</td>' +
              '<td>' +
                '<div class="admin-actions">' +
                  '<a class="admin-btn-sm" href="create-event.html?id=' + encodeURIComponent(event.id) + '">Edit</a>' +
                  '<button type="button" class="admin-btn-sm danger" data-delete="' + EventUI.escapeHtml(event.id) + '" data-title="' + EventUI.escapeHtml(event.title) + '">Delete</button>' +
                '</div>' +
              '</td>' +
            '</tr>'
          );
        }).join('');
      } catch (err) {
        AdminUI.tableError(body, 6, err.message || 'Could not load events.');
      }
    }

    body.addEventListener('click', async function (event) {
      var btn = event.target.closest('[data-delete]');
      if (!btn) return;
      var title = btn.getAttribute('data-title') || 'this event';
      if (!window.confirm('Delete "' + title + '"? This cannot be undone.')) return;

      btn.disabled = true;
      btn.textContent = 'Deleting…';
      try {
        await AdminAPI.deleteEvent(btn.getAttribute('data-delete'));
        AdminUI.showAlert(alertEl, 'Event deleted.', 'success');
        await loadEvents();
      } catch (err) {
        AdminUI.showAlert(alertEl, err.message || 'Could not delete this event.', 'error');
        btn.disabled = false;
        btn.textContent = 'Delete';
      }
    });

    await loadEvents();
  });
})();
