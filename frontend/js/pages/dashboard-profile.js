(function () {
  'use strict';

  SmartEventsDashboard.boot(async function (ctx) {
    const user = ctx.user;
    const profile = ctx.profile || {};
    const name = profile.full_name || (user.user_metadata && user.user_metadata.full_name) || '';
    const email = profile.email || user.email || '';

    const nameInput = document.getElementById('profileFullName');
    const emailInput = document.getElementById('profileEmail');
    const avatarInput = document.getElementById('profileAvatarUrl');
    const roleInput = document.getElementById('profileRole');
    const joinedInput = document.getElementById('profileJoined');
    const form = document.getElementById('profileForm');
    const alertEl = document.getElementById('profileAlert');
    const submitBtn = document.getElementById('profileSaveBtn');

    nameInput.value = name;
    emailInput.value = email;
    avatarInput.value = profile.avatar_url || '';
    roleInput.value = profile.role || 'user';
    joinedInput.value = profile.created_at
      ? new Date(profile.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : '';

    function refreshPreview() {
      const previewName = nameInput.value.trim() || 'Your name';
      document.getElementById('profilePreviewName').textContent = previewName;
      document.getElementById('profilePreviewEmail').textContent = email;
      SmartEventsDashboard.renderAvatar(
        document.getElementById('profilePreviewAvatar'),
        previewName,
        avatarInput.value.trim()
      );
    }

    refreshPreview();
    nameInput.addEventListener('input', refreshPreview);
    avatarInput.addEventListener('input', refreshPreview);

    function showAlert(message, type) {
      alertEl.textContent = message;
      alertEl.classList.remove('form-alert-error', 'form-alert-success');
      alertEl.classList.add(type === 'success' ? 'form-alert-success' : 'form-alert-error');
      alertEl.classList.add('active');
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      alertEl.classList.remove('active');

      const fullName = nameInput.value.trim();
      if (fullName.length < 2) {
        showAlert('Please enter your full name (minimum 2 characters).');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving…';

      const result = await SmartEventsAuth.updateProfile({
        fullName: fullName,
        avatarUrl: avatarInput.value.trim()
      });

      submitBtn.disabled = false;
      submitBtn.textContent = 'Save changes';

      if (!result.success) {
        showAlert(result.message || 'Could not update profile.');
        return;
      }

      showAlert('Profile updated successfully.', 'success');
      refreshPreview();
      SmartEventsDashboard.fillShell(user, result.profile || {
        full_name: fullName,
        email: email,
        avatar_url: avatarInput.value.trim()
      });
    });
  });
})();
