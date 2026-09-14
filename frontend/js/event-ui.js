/**
 * Shared UI helpers: event cards, loading / error / empty states.
 */
(function (global) {
  'use strict';

  const GRADIENTS = ['gradient-tech', 'gradient-music', 'gradient-business'];
  const CATEGORY_ICONS = {
    technology: '⌁',
    business: '◈',
    'music-and-arts': '♫',
    'music-arts': '♫',
    workshops: '✦',
    education: '🎓',
    sports: '🏆',
    entertainment: '♫',
    conferences: '🎙️',
    networking: '🤝'
  };

  let linkBase = '';

  function setLinkBase(base) {
    linkBase = base || '';
  }

  function eventDetailsHref(eventId) {
    return linkBase + 'event-details.html?id=' + encodeURIComponent(eventId);
  }

  function slugify(text) {
    return EventsAPI.slugify(text);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function formatEventDate(dateStr) {
    if (!dateStr) return { day: '--', month: '---', full: 'Date TBA' };
    const date = new Date(dateStr + 'T00:00:00');
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const full = date.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    return { day: day, month: month, full: full };
  }

  function formatEventTime(timeStr) {
    if (!timeStr) return 'Time TBA';
    const parts = timeStr.split(':');
    const date = new Date();
    date.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0);
    return date.toLocaleString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  function getGradientClass(index, categoryName) {
    const slug = slugify(categoryName);
    if (slug.includes('music') || slug.includes('entertainment')) return 'gradient-music';
    if (slug.includes('business')) return 'gradient-business';
    return GRADIENTS[index % GRADIENTS.length];
  }

  function getCategoryIcon(name) {
    return CATEGORY_ICONS[slugify(name)] || '✦';
  }

  function imageOverlayText(title) {
    const words = String(title || 'EVENT').split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return escapeHtml(words[0].toUpperCase()) + '<br><b>' + escapeHtml(words.slice(1).join(' ').toUpperCase()) + '</b>';
    }
    return escapeHtml((words[0] || 'EVENT').toUpperCase());
  }

  const EVENT_IMAGES = {
    tech: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    business: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80',
    education: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80',
    sports: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=800&q=80',
    music: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    workshop: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=800&q=80',
    conference: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80',
    networking: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=800&q=80'
  };

  function getEventImage(event) {
    if (event.image_url && String(event.image_url).trim().length > 5) {
      return event.image_url.trim();
    }
    const cat = slugify((event.categories && event.categories.name) || '');
    const title = String(event.title || '').toLowerCase();

    if (cat.includes('music') || cat.includes('entertainment') || title.includes('music') || title.includes('festival')) return EVENT_IMAGES.music;
    if (cat.includes('business') || title.includes('founder') || title.includes('summit')) return EVENT_IMAGES.business;
    if (cat.includes('education') || title.includes('edu') || title.includes('expo')) return EVENT_IMAGES.education;
    if (cat.includes('sport') || title.includes('marathon') || title.includes('run')) return EVENT_IMAGES.sports;
    if (cat.includes('workshop') || title.includes('microservices') || title.includes('coding')) return EVENT_IMAGES.workshop;
    if (cat.includes('conference') || title.includes('leadership')) return EVENT_IMAGES.conference;
    if (cat.includes('network') || title.includes('mixer')) return EVENT_IMAGES.networking;
    return EVENT_IMAGES.tech;
  }

  function renderEventCard(event, index) {
    if (!event) return '';
    const categoryName = (event.categories && event.categories.name) || 'Event';
    const formatted = formatEventDate(event.date);
    const gradient = getGradientClass(index || 0, categoryName);
    const href = eventDetailsHref(event.id);
    const priceText = (event.price && Number(event.price) > 0) ? '$' + Number(event.price).toFixed(2) : 'Free Pass';
    const seatsLeft = event.available_seats != null ? event.available_seats : event.capacity;
    const imgUrl = getEventImage(event);

    const imageContent =
      '<img src="' + escapeHtml(imgUrl) + '" alt="' + escapeHtml(event.title) + '" class="card-img" style="width:100%;height:100%;object-fit:cover;transition:transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);">' +
      '<div class="image-overlay-gradient" style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(16,19,17,0.15) 0%, rgba(16,19,17,0.85) 100%);pointer-events:none;z-index:1;"></div>' +
      '<div class="image-text" style="position:absolute;bottom:14px;left:16px;z-index:2;font-family:\'Space Grotesk\',sans-serif;font-weight:700;font-size:1.1rem;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,0.7);">' + imageOverlayText(event.title) + '</div>';

    return (
      '<article class="event-card reveal visible">' +
        '<a href="' + href + '" class="event-card-link" style="color:inherit;text-decoration:none;display:block;height:100%;">' +
          '<div class="event-image ' + gradient + '" style="position:relative;overflow:hidden;">' +
            '<span class="date-badge">' + formatted.day + '<br><small>' + formatted.month + '</small></span>' +
            '<span class="price-badge" style="position:absolute;top:14px;right:14px;background:rgba(16,19,17,0.85);backdrop-filter:blur(10px);color:var(--accent-primary);font-weight:700;font-size:0.78rem;padding:5px 12px;border-radius:99px;border:1px solid rgba(183,214,106,0.3);z-index:2;">' + escapeHtml(priceText) + '</span>' +
            imageContent +
          '</div>' +
          '<div class="event-card-body">' +
            '<span class="tag">' + escapeHtml(categoryName) + '</span>' +
            '<h3>' + escapeHtml(event.title) + '</h3>' +
            '<p style="margin-bottom:12px;">📍 ' + escapeHtml(event.location || event.venue || 'Venue TBA') + '</p>' +
            '<div class="event-meta">' +
              '<span>◷ ' + escapeHtml(formatEventTime(event.time)) + '</span>' +
              '<strong>' + (seatsLeft > 0 ? seatsLeft + ' seats left' : 'Sold out') + '</strong>' +
            '</div>' +
            '<div style="margin-top:16px;display:flex;justify-content:space-between;align-items:center;">' +
              '<span class="button button-ghost" style="padding:6px 14px;font-size:0.82rem;pointer-events:none;width:100%;justify-content:center;">View Details →</span>' +
            '</div>' +
          '</div>' +
        '</a>' +
      '</article>'
    );
  }

  function renderEventCards(events) {
    return events.map(function (event, i) {
      return renderEventCard(event, i);
    }).join('');
  }

  function renderSkeletonCards(count) {
    const num = count || 6;
    let html = '';
    for (let i = 0; i < num; i++) {
      html += (
        '<div class="event-card skeleton-card" style="opacity:0.6;animation:pulse 1.5s infinite ease-in-out;">' +
          '<div class="event-image gradient-tech" style="min-height:160px;background:rgba(255,255,255,0.05);"></div>' +
          '<div class="event-card-body" style="padding:20px;">' +
            '<div style="width:70px;height:18px;background:rgba(255,255,255,0.1);border-radius:10px;margin-bottom:12px;"></div>' +
            '<div style="width:90%;height:22px;background:rgba(255,255,255,0.12);border-radius:6px;margin-bottom:10px;"></div>' +
            '<div style="width:60%;height:14px;background:rgba(255,255,255,0.08);border-radius:4px;margin-bottom:16px;"></div>' +
            '<div style="width:100%;height:14px;background:rgba(255,255,255,0.06);border-radius:4px;"></div>' +
          '</div>' +
        '</div>'
      );
    }
    return html;
  }

  function renderLoading(container, message) {
    container.innerHTML =
      '<div class="data-state data-state-loading" role="status" aria-live="polite" style="width:100%;grid-column:1/-1;text-align:center;padding:40px 20px;">' +
        '<div class="data-state-spinner" aria-hidden="true" style="margin:0 auto 16px;"></div>' +
        '<p style="color:#94a3b8;font-size:0.95rem;">' + escapeHtml(message || 'Loading events from Supabase…') + '</p>' +
      '</div>';
  }

  function renderError(container, message, retryLabel, title) {
    let cleanTitle = title || 'Unable to Load Events';
    let cleanMessage = message || 'Please check your connection and try again.';

    if (String(message || '').includes('PGRST205') || String(message || '').includes('Could not find the table')) {
      cleanTitle = 'Database Setup Required';
      cleanMessage = 'The database tables have not been created in your Supabase project yet. Please open Supabase Dashboard → SQL Editor and run backend/database/schema.sql and seed.sql.';
    }

    container.innerHTML =
      '<div class="data-state data-state-error" role="alert" style="grid-column:1/-1;text-align:center;padding:48px 24px;background:rgba(239,68,68,0.06);border:1px solid rgba(239,68,68,0.2);border-radius:16px;">' +
        '<div class="data-state-icon" aria-hidden="true" style="font-size:2.5rem;margin-bottom:12px;">⚠️</div>' +
        '<h3 style="font-size:1.3rem;margin-bottom:8px;color:#f87171;">' + escapeHtml(cleanTitle) + '</h3>' +
        '<p style="max-width:540px;margin:0 auto 20px;color:#cbd5e1;line-height:1.6;">' + escapeHtml(cleanMessage) + '</p>' +
        '<button type="button" class="button button-primary data-state-retry">' +
          escapeHtml(retryLabel || 'Try Again') +
        '</button>' +
      '</div>';
  }

  function renderEmpty(container, title, message, actionHtml) {
    container.innerHTML =
      '<div class="data-state data-state-empty">' +
        '<div class="data-state-icon data-state-icon-empty" aria-hidden="true">○</div>' +
        '<h3>' + escapeHtml(title || 'Nothing here yet') + '</h3>' +
        '<p>' + escapeHtml(message || 'Check back soon for new content.') + '</p>' +
        (actionHtml || '') +
      '</div>';
  }

  function renderConfigMissing(container) {
    renderError(
      container,
      'Supabase is not configured. Copy frontend/js/supabase-config.example.js to supabase-config.js and add your Project URL and anon public key.',
      'Reload Page'
    );
    const btn = container.querySelector('.data-state-retry');
    if (btn) btn.addEventListener('click', function () { window.location.reload(); });
  }

  function bindRetry(container, callback) {
    const btn = container.querySelector('.data-state-retry');
    if (btn) {
      btn.addEventListener('click', callback);
    }
  }

  global.EventUI = {
    setLinkBase,
    eventDetailsHref,
    escapeHtml,
    formatEventDate,
    formatEventTime,
    getCategoryIcon,
    getGradientClass,
    renderEventCard,
    renderEventCards,
    renderSkeletonCards,
    renderLoading,
    renderError,
    renderEmpty,
    renderConfigMissing,
    bindRetry,
    slugify
  };
})(window);
