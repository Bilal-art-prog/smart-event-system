(function () {
  'use strict';

  function statusClass(status) {
    const s = String(status || 'pending').toLowerCase();
    return 'reg-status ' + EventUI.escapeHtml(s);
  }

  function renderRows(registrations) {
    if (!registrations || !registrations.length) {
      return '';
    }

    return registrations.map(function (row) {
      const event = row.events || {};
      const formatted = EventUI.formatEventDate(event.date);
      const canCancel = RegistrationsAPI.isActiveStatus(row.status);
      const href = EventUI.eventDetailsHref(event.id);

      return (
        '<tr>' +
          '<td>' +
            '<a href="' + href + '" class="reg-event-link"><strong>' + EventUI.escapeHtml(event.title || 'Event') + '</strong></a>' +
            '<div class="reg-category-tag">' + EventUI.escapeHtml(event.categories?.name || 'Event') + '</div>' +
          '</td>' +
          '<td>' +
            '<div>' + EventUI.escapeHtml(formatted.full) + '</div>' +
            '<small style="color:#878c9c;font-size:0.75rem;">' + EventUI.escapeHtml(EventUI.formatEventTime(event.time)) + '</small>' +
          '</td>' +
          '<td>' + EventUI.escapeHtml(event.location || '—') + '</td>' +
          '<td>' +
            '<span class="' + statusClass(row.status) + '">' +
              (row.status === 'confirmed' ? '✓ Confirmed' : EventUI.escapeHtml(row.status || 'pending')) +
            '</span>' +
          '</td>' +
          '<td>' +
            '<div style="display:flex;align-items:center;gap:8px;">' +
              '<a href="' + href + '" class="button button-ghost" style="padding:4px 10px;font-size:0.75rem;min-height:32px;">View Event</a>' +
              '<button type="button" class="btn-cancel-reg" data-cancel-id="' + EventUI.escapeHtml(row.id) + '" data-title="' + EventUI.escapeHtml(event.title || 'this event') + '"' + (canCancel ? '' : ' disabled') + '>' +
                (canCancel ? 'Cancel Pass' : 'Cancelled') +
              '</button>' +
            '</div>' +
          '</td>' +
        '</tr>'
      );
    }).join('');
  }

  async function loadTable(userId) {
    const body = document.getElementById('registrationsTableBody');
    const empty = document.getElementById('registrationsEmpty');
    const tableWrap = document.getElementById('regTableWrap');

    if (body) {
      body.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;color:var(--muted);">Loading your event registrations…</td></tr>';
    }

    try {
      const rows = await RegistrationsAPI.getUserRegistrations(userId);
      const countEl = document.getElementById('registrationsCountLabel');
      if (countEl) {
        countEl.textContent = rows.length === 1 ? '1 active registration' : rows.length + ' total registrations';
      }
      if (!rows.length) {
        if (tableWrap) tableWrap.hidden = true;
        if (empty) {
          empty.hidden = false;
          EventUI.renderEmpty(
            empty,
            'No registrations found',
            'You have not registered for any events yet. Explore upcoming summits and workshops!',
            '<a class="button button-primary" href="../events.html">Browse Events Catalog →</a>'
          );
        }
        return;
      }

      if (empty) empty.hidden = true;
      if (tableWrap) tableWrap.hidden = false;
      if (body) body.innerHTML = renderRows(rows);
    } catch (err) {
      console.error('[Dashboard Registrations]', err);
      if (tableWrap) tableWrap.hidden = true;
      if (empty) {
        empty.hidden = false;
        EventUI.renderError(empty, err.message || 'Could not load your registrations.');
      }
    }
  }

  SmartEventsDashboard.boot(async function (ctx) {
    await loadTable(ctx.user.id);

    const tableWrap = document.getElementById('regTableWrap');
    if (tableWrap) {
      tableWrap.addEventListener('click', async function (event) {
        const btn = event.target.closest('[data-cancel-id]');
        if (!btn || btn.disabled) return;

        const title = btn.getAttribute('data-title') || 'this event';
        const regId = btn.getAttribute('data-cancel-id');

        if (!window.confirm('Are you sure you want to cancel your pass for "' + title + '"?\nThis will release your seat for other attendees.')) {
          return;
        }

        btn.disabled = true;
        btn.textContent = 'Cancelling…';

        try {
          await RegistrationsAPI.cancelRegistration(regId);
          await loadTable(ctx.user.id);
        } catch (err) {
          window.alert(err.message || 'Could not cancel this registration.');
          btn.disabled = false;
          btn.textContent = 'Cancel Pass';
        }
      });
    }
  });
})();

