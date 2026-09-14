(function () {
  'use strict';

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    return EventUI.formatEventDate(dateStr).full;
  }

  SmartEventsAdmin.boot(async function () {
    const client = SmartEventsDB.getClient();
    const today = new Date().toISOString().slice(0, 10);

    const [eventsRes, usersRes, regsRes, upcomingRes, recentRes] = await Promise.all([
      client.from('events').select('id', { count: 'exact', head: true }),
      client.from('profiles').select('id', { count: 'exact', head: true }),
      client.from('registrations').select('id', { count: 'exact', head: true }),
      client.from('events').select('id, title, date, location').gte('date', today).order('date', { ascending: true }).limit(6),
      client.from('registrations').select('id, status, registration_date, profiles!user_id(full_name, email), events(title)').order('registration_date', { ascending: false }).limit(6)
    ]);

    document.getElementById('statTotalEvents').textContent = String(eventsRes.count || 0);
    document.getElementById('statTotalUsers').textContent = String(usersRes.count || 0);
    document.getElementById('statTotalRegistrations').textContent = String(regsRes.count || 0);

    const upcomingBody = document.getElementById('upcomingEventsBody');
    const upcoming = upcomingRes.data || [];
    if (upcomingRes.error || !upcoming.length) {
      upcomingBody.innerHTML = '<tr><td colspan="3" class="admin-empty">No upcoming events yet.</td></tr>';
    } else {
      upcomingBody.innerHTML = upcoming.map(function (event) {
        return (
          '<tr>' +
            '<td><strong>' + EventUI.escapeHtml(event.title) + '</strong></td>' +
            '<td>' + EventUI.escapeHtml(formatDate(event.date)) + '</td>' +
            '<td>' + EventUI.escapeHtml(event.location || '—') + '</td>' +
          '</tr>'
        );
      }).join('');
    }

    const recentBody = document.getElementById('recentRegistrationsBody');
    const recent = recentRes.data || [];
    if (recentRes.error || !recent.length) {
      recentBody.innerHTML = '<tr><td colspan="3" class="admin-empty">No registrations yet.</td></tr>';
    } else {
      recentBody.innerHTML = recent.map(function (row) {
        const attendee = (row.profiles && (row.profiles.full_name || row.profiles.email)) || 'Attendee';
        const eventTitle = (row.events && row.events.title) || 'Event';
        return (
          '<tr>' +
            '<td><strong>' + EventUI.escapeHtml(attendee) + '</strong></td>' +
            '<td>' + EventUI.escapeHtml(eventTitle) + '</td>' +
            '<td><span class="admin-badge">' + EventUI.escapeHtml(row.status || 'pending') + '</span></td>' +
          '</tr>'
        );
      }).join('');
    }
  });
})();
