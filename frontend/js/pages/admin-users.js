(function () {
  'use strict';

  SmartEventsAdmin.boot(async function () {
    var body = document.getElementById('usersTableBody');

    AdminUI.tableLoading(body, 4);
    try {
      var users = await AdminAPI.listUsers();
      if (!users.length) {
        AdminUI.tableEmpty(body, 4, 'No users found.');
        return;
      }

      body.innerHTML = users.map(function (user) {
        var joined = user.created_at
          ? new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
          : '—';
        return (
          '<tr>' +
            '<td><strong>' + EventUI.escapeHtml(user.full_name || '—') + '</strong></td>' +
            '<td>' + EventUI.escapeHtml(user.email || '—') + '</td>' +
            '<td><span class="admin-badge">' + EventUI.escapeHtml(user.role || 'user') + '</span></td>' +
            '<td>' + EventUI.escapeHtml(joined) + '</td>' +
          '</tr>'
        );
      }).join('');
    } catch (err) {
      AdminUI.tableError(body, 4, err.message || 'Could not load users.');
    }
  });
})();
