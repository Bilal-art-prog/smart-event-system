(function () {
  'use strict';

  const rootEl = document.getElementById('event-details-content');
  const relatedGridEl = document.getElementById('related-events-grid');

  const modalEl = document.getElementById('registrationModal');
  const closeBtn = document.getElementById('regModalCloseBtn');
  const stepConfirm = document.getElementById('regStepConfirm');
  const stepLoading = document.getElementById('regStepLoading');
  const stepSuccess = document.getElementById('regStepSuccess');
  const stepError = document.getElementById('regStepError');
  const submitBtn = document.getElementById('btnConfirmModalSubmit');
  const cancelBtn = document.getElementById('btnConfirmModalCancel');
  const successCloseBtn = document.getElementById('btnSuccessClose');
  const errorCloseBtn = document.getElementById('btnErrorClose');
  const alertEl = document.getElementById('regModalAlert');

  let currentEvent = null;
  let currentSeatsRemaining = null;

  function getEventIdFromUrl() {
    return new URLSearchParams(window.location.search).get('id');
  }

  function getActionFromUrl() {
    return new URLSearchParams(window.location.search).get('action');
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  function showPageLoading() {
    if (!rootEl) return;
    rootEl.hidden = true;
    EventUI.renderLoading(rootEl.parentElement.querySelector('#event-details-loader'), 'Loading event details…');
  }

  function showPageError(message) {
    const loader = document.getElementById('event-details-loader');
    if (loader) {
      EventUI.renderError(loader, message, 'Back to Events');
      EventUI.bindRetry(loader, function () {
        window.location.href = 'events.html';
      });
      const btn = loader.querySelector('.data-state-retry');
      if (btn) btn.textContent = 'Back to Events';
    }
    if (rootEl) rootEl.hidden = true;
  }

  function showStep(stepName) {
    if (stepConfirm) stepConfirm.hidden = stepName !== 'confirm';
    if (stepLoading) stepLoading.hidden = stepName !== 'loading';
    if (stepSuccess) stepSuccess.hidden = stepName !== 'success';
    if (stepError) stepError.hidden = stepName !== 'error';

    if (stepConfirm) stepConfirm.classList.toggle('active', stepName === 'confirm');
    if (stepLoading) stepLoading.classList.toggle('active', stepName === 'loading');
    if (stepSuccess) stepSuccess.classList.toggle('active', stepName === 'success');
    if (stepError) stepError.classList.toggle('active', stepName === 'error');
  }

  function openModal() {
    if (!modalEl) return;
    showStep('confirm');
    if (alertEl) {
      alertEl.textContent = '';
      alertEl.classList.remove('active', 'form-alert-error', 'form-alert-success');
    }
    modalEl.classList.add('active');
    modalEl.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove('active');
    modalEl.setAttribute('aria-hidden', 'true');
  }

  function populateEvent(event, seatsRemaining) {
    currentEvent = event;
    currentSeatsRemaining = seatsRemaining;

    const categoryName = event.categories?.name || 'Event';
    const formatted = EventUI.formatEventDate(event.date);
    const capacity = event.capacity || 0;
    const registered = seatsRemaining != null ? Math.max(0, capacity - seatsRemaining) : null;
    const pct = capacity && registered != null ? Math.min(100, Math.round((registered / capacity) * 100)) : 0;

    document.title = event.title + ' | Smart Events';

    setText('breadcrumb-current', event.title);
    setText('badge-category', '✦ ' + categoryName);
    setHtml('event-hero-title', EventUI.escapeHtml(event.title));
    setText('event-hero-summary', event.description || 'Details coming soon.');
    setText('meta-date', formatted.full);
    setText('meta-time', EventUI.formatEventTime(event.time));
    setText('meta-location', event.location || '—');
    setText('meta-organizer', event.organizer || '—');

    const aboutEl = document.getElementById('about-description');
    if (aboutEl) {
      aboutEl.innerHTML = event.description
        ? '<p>' + EventUI.escapeHtml(event.description) + '</p>'
        : '<p>No detailed description has been added for this event yet.</p>';
    }

    setText('venue-name', event.location || 'Venue TBA');
    setText('venue-address', event.location || '');

    setText('sidebar-capacity', 'Cap. ' + capacity);
    if (seatsRemaining != null) {
      setText('seats-left-pill', seatsRemaining > 0 ? seatsRemaining + ' Left' : 'Sold Out');
      setText('seats-note-registered', registered + ' / ' + capacity + ' Registered');
      setText('seats-note-percent', pct + '% Booked');
      const fill = document.getElementById('seats-progress-fill');
      if (fill) fill.style.width = pct + '%';
      const track = document.querySelector('.progress-track');
      if (track) {
        track.setAttribute('aria-valuenow', String(registered || 0));
        track.setAttribute('aria-valuemax', String(capacity));
      }
    } else {
      setText('seats-left-pill', capacity + ' Max');
      setText('seats-note-registered', '— / ' + capacity);
      setText('seats-note-percent', '—');
    }

    const loader = document.getElementById('event-details-loader');
    if (loader) loader.innerHTML = '';
    if (rootEl) rootEl.hidden = false;
  }

  let regQuantity = 1;

  function setupModalEventListeners(currentUser, event) {
    regQuantity = 1;
    const qtyValEl = document.getElementById('regQtyVal');
    const qtyMinusEl = document.getElementById('regQtyMinus');
    const qtyPlusEl = document.getElementById('regQtyPlus');
    const maxQty = Math.max(1, currentSeatsRemaining != null ? currentSeatsRemaining : 10);

    if (qtyValEl) qtyValEl.textContent = '1';

    if (qtyMinusEl) {
      qtyMinusEl.onclick = function () {
        if (regQuantity > 1) {
          regQuantity -= 1;
          if (qtyValEl) qtyValEl.textContent = String(regQuantity);
        }
      };
    }

    if (qtyPlusEl) {
      qtyPlusEl.onclick = function () {
        if (regQuantity < maxQty) {
          regQuantity += 1;
          if (qtyValEl) qtyValEl.textContent = String(regQuantity);
        }
      };
    }

    if (closeBtn) closeBtn.onclick = closeModal;
    if (cancelBtn) cancelBtn.onclick = closeModal;
    if (successCloseBtn) successCloseBtn.onclick = closeModal;
    if (errorCloseBtn) errorCloseBtn.onclick = closeModal;

    if (modalEl) {
      modalEl.onclick = function (e) {
        if (e.target === modalEl) closeModal();
      };
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalEl && modalEl.classList.contains('active')) {
        closeModal();
      }
    });

    if (submitBtn) {
      submitBtn.onclick = async function () {
        if (!currentUser) return;
        showStep('loading');

        try {
          const res = await RegistrationsAPI.registerForEvent(currentUser.id, event.id, regQuantity);

          if (res.alreadyRegistered) {
            setText('regErrorTitle', 'Already Registered');
            setText('regErrorMsg', 'You have already confirmed your registration for this event.');
            const dashBtn = document.getElementById('btnErrorGoToDashboard');
            if (dashBtn) dashBtn.hidden = false;
            showStep('error');
            updateRegisteredButtonState();
            return;
          }

          // Registration Success! Update local seats remaining count
          if (currentSeatsRemaining != null && currentSeatsRemaining > 0) {
            currentSeatsRemaining = Math.max(0, currentSeatsRemaining - regQuantity);
            populateEvent(event, currentSeatsRemaining);
          }

          const passCode = res.registration && res.registration.id
            ? '#REG-' + res.registration.id.slice(0, 8).toUpperCase()
            : '#REG-PASS';

          setText('stubEventTitle', event.title);
          setText('stubEventDate', EventUI.formatEventDate(event.date).full);
          setText('stubPassId', passCode);
          setHtml('regSuccessMsg', 'Your pass for <strong>' + EventUI.escapeHtml(event.title) + '</strong> has been reserved successfully.');

          showStep('success');
          updateRegisteredButtonState();
        } catch (err) {
          console.error('[Registration submit error]', err);
          if (err.code === 'EVENT_FULL' || (err.message && err.message.toLowerCase().includes('capacity'))) {
            setText('regErrorTitle', 'Event Full');
            setText('regErrorMsg', err.message || 'Sorry, this event has reached full capacity.');
            const dashBtn = document.getElementById('btnErrorGoToDashboard');
            if (dashBtn) dashBtn.hidden = true;
            showStep('error');
          } else {
            showStep('confirm');
            if (alertEl) {
              alertEl.textContent = err.message || 'Could not complete registration. Please try again.';
              alertEl.classList.add('active', 'form-alert-error');
            }
          }
        }
      };
    }
  }

  function updateRegisteredButtonState() {
    const primary = document.getElementById('btnRegisterEvent');
    const secondary = document.getElementById('btnAuthSecondary');
    const statusMsg = document.getElementById('registerStatusMsg');

    if (primary) {
      primary.textContent = '✓ View My Registration';
      primary.disabled = false;
      primary.onclick = function () {
        window.location.href = 'dashboard/registrations.html';
      };
    }
    if (secondary) {
      secondary.hidden = false;
      secondary.href = 'dashboard/registrations.html';
      secondary.textContent = 'Open dashboard';
    }
    if (statusMsg) statusMsg.textContent = 'You are registered for this event.';
  }

  async function bindRegistrationCta(event, seatsRemaining) {
    const primary = document.getElementById('btnRegisterEvent');
    const secondary = document.getElementById('btnAuthSecondary');
    const statusMsg = document.getElementById('registerStatusMsg');
    if (!primary) return;

    const redirectTarget = 'event-details.html?id=' + event.id + '&action=confirm';
    const loginUrl = 'login.html?redirect=' + encodeURIComponent(redirectTarget);
    let currentUser = null;
    let profile = null;

    try {
      currentUser = await SmartEventsAuth.getUser();
      if (currentUser) {
        profile = await SmartEventsAuth.getProfile(currentUser.id);
      }
    } catch (err) {
      currentUser = null;
    }

    function setGuestState() {
      primary.textContent = 'Register for Event →';
      primary.disabled = false;
      if (secondary) {
        secondary.hidden = false;
        secondary.href = loginUrl;
        secondary.textContent = 'Already have an account? Log In';
      }
      if (statusMsg) statusMsg.textContent = 'Sign in to confirm your pass.';
    }

    function setSoldOutState() {
      primary.textContent = 'Event Sold Out';
      primary.disabled = true;
      if (secondary) {
        secondary.hidden = false;
        secondary.href = 'events.html';
        secondary.textContent = 'Browse other events';
      }
      if (statusMsg) statusMsg.textContent = 'This event has reached full capacity.';
    }

    function setReadyState() {
      primary.textContent = 'Register for Event →';
      primary.disabled = false;
      if (secondary) {
        secondary.hidden = false;
        secondary.href = 'dashboard/dashboard.html';
        secondary.textContent = 'Go to dashboard';
      }
      if (statusMsg) statusMsg.textContent = 'Instant pass confirmation.';
    }

    // 1. Guest User Flow
    if (!currentUser) {
      setGuestState();
      primary.onclick = function () {
        window.location.href = loginUrl;
      };
      return;
    }

    // Setup modal elements & handlers for logged-in user
    setupModalEventListeners(currentUser, event);

    // Fill Modal Summary Data
    const formatted = EventUI.formatEventDate(event.date);
    const timeFormatted = EventUI.formatEventTime(event.time);
    const userName = (profile && profile.full_name) || currentUser.user_metadata?.full_name || currentUser.email || 'Attendee';

    setText('modalSummaryEvent', event.title);
    setText('modalSummaryDateTime', formatted.full + ' at ' + timeFormatted);
    setText('modalSummaryLocation', event.location || 'Venue TBA');
    setText('modalSummaryUser', userName);
    setText('modalSummaryEmail', currentUser.email || '');

    if (seatsRemaining != null && seatsRemaining <= 5 && seatsRemaining > 0) {
      setHtml('modalSummarySeats', '<span class="seat-badge-warning">⚠️ Only ' + seatsRemaining + ' seats remaining!</span>');
    } else if (seatsRemaining === 0) {
      setHtml('modalSummarySeats', '<span class="seat-badge-warning" style="color:#ef4444;background:rgba(239,68,68,0.12);border-color:rgba(239,68,68,0.3)">❌ Event Sold Out</span>');
    } else {
      setHtml('modalSummarySeats', '<span class="seat-badge-guaranteed">⚡ Seat Guaranteed</span>');
    }

    // 2. Check Existing Registration
    let existing = null;
    try {
      existing = await RegistrationsAPI.getRegistrationForEvent(currentUser.id, event.id);
    } catch (err) {
      existing = null;
    }

    if (existing && RegistrationsAPI.isActiveStatus(existing.status)) {
      updateRegisteredButtonState();
      return;
    }

    // 3. Check Sold Out
    if (seatsRemaining != null && seatsRemaining <= 0) {
      setSoldOutState();
      return;
    }

    // 4. Ready State -> Open Modal
    setReadyState();
    primary.onclick = function () {
      openModal();
    };

    // Auto open modal if returning from login with action=confirm
    if (getActionFromUrl() === 'confirm') {
      openModal();
      // Clean query string
      try {
        window.history.replaceState({}, document.title, window.location.pathname + '?id=' + event.id);
      } catch (e) {
        // Ignored if standard browser
      }
    }
  }

  async function loadRelatedEvents(event) {
    if (!relatedGridEl) return;

    try {
      const related = await EventsAPI.getRelatedEvents(event.category_id, event.id, 3);

      if (!related.length) {
        EventUI.renderEmpty(
          relatedGridEl,
          'No related events',
          'Check back later for more events in this category.',
          '<a class="button button-ghost" href="events.html">Browse All Events</a>'
        );
        return;
      }

      relatedGridEl.innerHTML = EventUI.renderEventCards(related);
    } catch (err) {
      console.error('[Related Events]', err);
      EventUI.renderError(relatedGridEl, 'Could not load related events.');
      EventUI.bindRetry(relatedGridEl, function () { loadRelatedEvents(event); });
    }
  }

  async function loadEventDetails() {
    if (!SmartEventsDB.isConfigured()) {
      showPageError(
        'Supabase is not configured. Copy frontend/js/supabase-config.example.js to supabase-config.js and add your Project URL and anon public key.'
      );
      return;
    }

    showPageLoading();

    try {
      let eventId = getEventIdFromUrl();

      if (!eventId) {
        // If no ID is in URL, preview the first upcoming event
        const upcoming = await EventsAPI.getEvents({ limit: 1 });
        if (upcoming && upcoming.length > 0) {
          eventId = upcoming[0].id;
        } else {
          showPageError('No event ID was provided. Open an event from the events catalog.');
          return;
        }
      }

      const [event, seatsRemaining] = await Promise.all([
        EventsAPI.getEventById(eventId),
        EventsAPI.getSeatsRemaining(eventId).catch(function () { return null; })
      ]);

      if (!event) {
        showPageError('This event was not found. It may have been removed or the link is invalid.');
        return;
      }

      populateEvent(event, seatsRemaining);
      await bindRegistrationCta(event, seatsRemaining);
      await loadRelatedEvents(event);
    } catch (err) {
      console.error('[Event Details]', err);
      showPageError(err.message || 'Failed to load event details from Supabase.');
    }
  }

  document.addEventListener('DOMContentLoaded', loadEventDetails);
})();

