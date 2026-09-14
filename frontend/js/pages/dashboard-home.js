(function () {
  'use strict';

  function formatJoined(dateValue) {
    if (!dateValue) return '';
    return 'Member since ' + new Date(dateValue).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric'
    });
  }

  SmartEventsDashboard.boot(async function (ctx) {
    const user = ctx.user;
    const profile = ctx.profile || {};
    const name = profile.full_name || (user.user_metadata && user.user_metadata.full_name) || 'Attendee';
    const email = profile.email || user.email || '';
    const role = profile.role || 'user';

    const avatar = document.getElementById('userAvatar');
    SmartEventsDashboard.renderAvatar(avatar, name, profile.avatar_url);

    document.getElementById('welcomeName').textContent = 'Welcome back, ' + name.split(' ')[0];
    document.getElementById('userFullName').textContent = name;
    document.getElementById('userEmail').textContent = email;
    document.getElementById('userRoleBadge').textContent = String(role).toUpperCase();
    document.getElementById('userCreatedAt').textContent = formatJoined(profile.created_at || user.created_at);

    EventUI.renderLoading(document.getElementById('userRegistrationsGrid'), 'Loading your registrations…');
    EventUI.renderLoading(document.getElementById('recommendedEventsGrid'), 'Loading upcoming events…');

    const regs = await RegistrationsAPI.getUserRegistrations(user.id).catch(function () { return []; });
    const active = regs.filter(function (row) {
      return RegistrationsAPI.isActiveStatus(row.status);
    });

    document.getElementById('statRegistrationsCount').textContent = String(active.length);
    document.getElementById('statTotalCount').textContent = String(regs.length);

    const upcomingRegistered = active.filter(function (row) {
      return row.events && row.events.date >= new Date().toISOString().slice(0, 10);
    }).length;
    document.getElementById('statUpcomingCount').textContent = String(upcomingRegistered);

    const preview = document.getElementById('userRegistrationsGrid');
    if (!active.length) {
      EventUI.renderEmpty(
        preview,
        'No active registrations',
        'You have not registered for any upcoming events yet.',
        '<a class="button button-primary" href="../events.html">Explore Events <span>↗</span></a>'
      );
    } else {
      preview.innerHTML = EventUI.renderEventCards(
        active.slice(0, 3).map(function (row) { return row.events; }).filter(Boolean)
      );
    }

    const recGrid = document.getElementById('recommendedEventsGrid');
    try {
      const events = await EventsAPI.getEvents({ limit: 3 });
      if (!events.length) {
        EventUI.renderEmpty(recGrid, 'No upcoming events', 'Check back soon for new listings.');
      } else {
        recGrid.innerHTML = EventUI.renderEventCards(events);
      }
    } catch (err) {
      EventUI.renderError(recGrid, err.message || 'Could not load upcoming events.');
    }
  });
})();
