/**
 * Admin shell: layout, sidebar identity, admin-only gate.
 */
(function (global) {
  'use strict';

  function initialsFrom(name) {
    return String(name || 'A')
      .split(' ')
      .filter(Boolean)
      .map(function (part) { return part[0]; })
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  function fillShell(user, profile) {
    const name = (profile && profile.full_name) || (user.user_metadata && user.user_metadata.full_name) || 'Admin';
    const email = (profile && profile.email) || user.email || '';
    const avatarEl = document.getElementById('adminAvatar');
    const nameEl = document.getElementById('adminName');
    const emailEl = document.getElementById('adminEmail');

    if (avatarEl) {
      if (profile && profile.avatar_url) {
        avatarEl.innerHTML = '<img src="' + EventUI.escapeHtml(profile.avatar_url) + '" alt="">';
      } else {
        avatarEl.textContent = initialsFrom(name);
      }
    }
    if (nameEl) nameEl.textContent = name;
    if (emailEl) emailEl.textContent = email;

    document.querySelectorAll('[data-logout]').forEach(function (el) {
      if (el.dataset.logoutBound === '1') return;
      el.dataset.logoutBound = '1';
      el.addEventListener('click', function (event) {
        event.preventDefault();
        SmartEventsAuth.signOut();
      });
    });
  }

  function showDenied() {
    const gate = document.getElementById('adminAuthGate');
    if (!gate) return;
    gate.innerHTML =
      '<div class="admin-denied">' +
        '<h2>Admin access required</h2>' +
        '<p>This area is reserved for administrators. Sign in with an admin account, or return to the public site.</p>' +
        '<a class="button button-primary" href="../index.html">Back to site</a>' +
      '</div>';
  }

  async function boot(pageCallback) {
    const session = await SmartEventsAuth.requireAuth();
    if (!session || !session.user) return null;

    const profile = await SmartEventsAuth.getProfile(session.user.id);
    const role = profile && profile.role;

    if (role !== 'admin') {
      showDenied();
      return null;
    }

    document.body.classList.add('is-authenticated');
    fillShell(session.user, profile);

    const context = { user: session.user, profile: profile, session: session };
    if (typeof pageCallback === 'function') {
      await pageCallback(context);
    }
    return context;
  }

  global.SmartEventsAdmin = {
    boot,
    fillShell
  };
})(window);
