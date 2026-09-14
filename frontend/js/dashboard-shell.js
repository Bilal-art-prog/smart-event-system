/**
 * Shared dashboard shell: auth gate, sidebar user chip, logout.
 */
(function (global) {
  'use strict';

  function initialsFrom(name) {
    return String(name || 'U')
      .split(' ')
      .filter(Boolean)
      .map(function (part) { return part[0]; })
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  function renderAvatar(container, name, avatarUrl) {
    if (!container) return;
    if (avatarUrl) {
      container.innerHTML = '<img src="' + EventUI.escapeHtml(avatarUrl) + '" alt="">';
    } else {
      container.textContent = initialsFrom(name);
    }
  }

  function fillShell(user, profile) {
    const name = (profile && profile.full_name) || (user.user_metadata && user.user_metadata.full_name) || 'Attendee';
    const email = (profile && profile.email) || user.email || '';
    const avatarUrl = profile && profile.avatar_url;

    renderAvatar(document.getElementById('shellAvatar'), name, avatarUrl);
    const nameEl = document.getElementById('shellUserName');
    const emailEl = document.getElementById('shellUserEmail');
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

  async function boot(pageCallback) {
    const session = await SmartEventsAuth.requireAuth();
    if (!session || !session.user) return null;

    document.body.classList.add('is-authenticated');

    if (global.EventUI && typeof EventUI.setLinkBase === 'function') {
      EventUI.setLinkBase(SmartEventsAuth.getPaths().root);
    }

    let profile = await SmartEventsAuth.getProfile(session.user.id);
    if (!profile && typeof SmartEventsAuth.ensureProfile === 'function') {
      profile = await SmartEventsAuth.ensureProfile(session.user);
    }
    fillShell(session.user, profile);

    const context = { user: session.user, profile: profile, session: session };
    if (typeof pageCallback === 'function') {
      await pageCallback(context);
    }
    return context;
  }

  global.SmartEventsDashboard = {
    boot,
    fillShell,
    renderAvatar,
    initialsFrom
  };
})(window);
