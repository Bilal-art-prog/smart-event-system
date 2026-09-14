(function () {
  'use strict';

  const listEl = document.getElementById('categories-list');
  const countEl = document.getElementById('ribbon-category-count');
  const eventsCountEl = document.getElementById('ribbon-events-count');

  if (!listEl) return;

  const CATEGORY_IMAGES = {
    business: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=800&q=80',
    conferences: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80',
    education: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80',
    entertainment: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    networking: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=800&q=80',
    sports: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=800&q=80',
    technology: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    workshops: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=800&q=80'
  };

  function getCategoryImage(category) {
    if (category.image_url && String(category.image_url).trim().length > 5) {
      return category.image_url.trim();
    }
    const slug = EventsAPI.slugify(category.name);
    return CATEGORY_IMAGES[slug] || CATEGORY_IMAGES.technology;
  }

  function renderCategoryCard(category, index) {
    const slug = EventsAPI.slugify(category.name);
    const icon = EventUI.getCategoryIcon(category.name);
    const count = category.event_count || 0;
    const countLabel = count === 1 ? '1 Event' : count + ' Events';
    const description = category.description || 'Explore upcoming experiences in this category.';
    const href = 'events.html?category=' + encodeURIComponent(slug);
    const imgUrl = getCategoryImage(category);

    return (
      '<a class="category-feature-card reveal visible" href="' + href + '" style="animation-delay:' + (index * 0.05) + 's">' +
        '<div class="category-card-bg-wrap">' +
          '<img src="' + EventUI.escapeHtml(imgUrl) + '" alt="' + EventUI.escapeHtml(category.name) + '" class="category-card-bg-img">' +
          '<div class="category-card-overlay"></div>' +
        '</div>' +
        '<div class="category-card-content">' +
          '<div class="category-card-head">' +
            '<div class="category-card-icon">' + icon + '</div>' +
            '<span class="category-count-badge">' + EventUI.escapeHtml(countLabel) + '</span>' +
          '</div>' +
          '<div class="category-body">' +
            '<h3>' + EventUI.escapeHtml(category.name) + '</h3>' +
            '<p>' + EventUI.escapeHtml(description) + '</p>' +
          '</div>' +
          '<div class="category-card-foot">' +
            '<span>Explore ' + EventUI.escapeHtml(category.name) + '</span>' +
            '<span class="category-arrow-circle">↗</span>' +
          '</div>' +
        '</div>' +
      '</a>'
    );
  }

  async function loadCategories() {
    if (!SmartEventsDB.isConfigured()) {
      EventUI.renderConfigMissing(listEl);
      return;
    }

    EventUI.renderLoading(listEl, 'Loading categories…');

    try {
      const categories = await EventsAPI.getCategoryEventCounts();

      if (countEl) countEl.textContent = categories.length + ' Categories';
      if (eventsCountEl) {
        const total = categories.reduce(function (sum, c) { return sum + (c.event_count || 0); }, 0);
        eventsCountEl.textContent = total + ' Events';
      }

      if (!categories.length) {
        EventUI.renderEmpty(
          listEl,
          'No categories yet',
          'Add categories in Supabase or run backend/database/seed.sql to populate sample data.',
          '<a class="button button-primary" href="events.html">View Events</a>'
        );
        return;
      }

      listEl.innerHTML = categories.map(renderCategoryCard).join('');
    } catch (err) {
      console.error('[Categories Page]', err);
      EventUI.renderError(listEl, err.message || 'Failed to load categories from Supabase.');
      EventUI.bindRetry(listEl, loadCategories);
    }
  }

  document.addEventListener('DOMContentLoaded', loadCategories);
})();
