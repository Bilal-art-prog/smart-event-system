(function () {
  'use strict';

  const gridEl = document.getElementById('events-grid');
  const filterEl = document.getElementById('category-filter');
  const searchEl = document.getElementById('events-search-input');
  const sortEl = document.getElementById('sort-filter');
  const clearBtn = document.getElementById('clear-filters-btn');
  const headingEl = document.getElementById('events-heading');
  const subheadingEl = document.getElementById('events-subheading');

  if (!gridEl) return;

  let allCategories = [];
  let searchTimeout = null;

  function getQueryParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      category: params.get('category') || '',
      search: params.get('search') || '',
      sort: params.get('sort') || 'upcoming'
    };
  }

  function updateQueryParams(params) {
    const url = new URL(window.location.href);
    if (params.category) url.searchParams.set('category', params.category);
    else url.searchParams.delete('category');

    if (params.search) url.searchParams.set('search', params.search);
    else url.searchParams.delete('search');

    if (params.sort && params.sort !== 'upcoming') url.searchParams.set('sort', params.sort);
    else url.searchParams.delete('sort');

    window.history.replaceState({}, '', url.toString());
  }

  function updateHeading(category, searchTerm) {
    if (!headingEl) return;
    if (searchTerm) {
      headingEl.textContent = 'Search: "' + searchTerm + '"';
      if (subheadingEl) subheadingEl.textContent = 'Showing events matching your search terms.';
    } else if (category) {
      headingEl.textContent = category.name + ' Events';
      if (subheadingEl) subheadingEl.textContent = category.description || 'Browse upcoming events in this category.';
    } else {
      headingEl.textContent = 'Discover Upcoming Events';
      if (subheadingEl) subheadingEl.textContent = 'Browse events and find something worth attending.';
    }
  }

  function toggleClearButton() {
    if (!clearBtn) return;
    const { category, search, sort } = getQueryParams();
    const hasActiveFilters = Boolean(category || search || (sort && sort !== 'upcoming'));
    clearBtn.style.display = hasActiveFilters ? 'inline-block' : 'none';
  }

  function populateFilterDropdown(categories, activeCategorySlug) {
    if (!filterEl) return;
    let options = '<option value="">All Categories</option>';
    categories.forEach(function (cat) {
      const slug = EventsAPI.slugify(cat.name);
      const selected = (slug === activeCategorySlug || cat.id === activeCategorySlug) ? ' selected' : '';
      options += '<option value="' + EventUI.escapeHtml(slug) + '"' + selected + '>' +
        EventUI.escapeHtml(cat.name) + '</option>';
    });
    filterEl.innerHTML = options;
  }

  function clearAllFilters() {
    if (filterEl) filterEl.value = '';
    if (searchEl) searchEl.value = '';
    if (sortEl) sortEl.value = 'upcoming';
    updateQueryParams({ category: '', search: '', sort: 'upcoming' });
    loadEvents();
  }

  async function loadEvents() {
    if (!SmartEventsDB.isConfigured()) {
      EventUI.renderConfigMissing(gridEl);
      return;
    }

    // Render skeleton cards during loading state
    gridEl.innerHTML = EventUI.renderSkeletonCards(6);

    try {
      const queryParams = getQueryParams();
      if (searchEl && searchEl.value !== queryParams.search) {
        searchEl.value = queryParams.search;
      }
      if (sortEl && sortEl.value !== queryParams.sort) {
        sortEl.value = queryParams.sort;
      }

      if (!allCategories.length) {
        allCategories = await EventsAPI.getCategories();
      }
      populateFilterDropdown(allCategories, queryParams.category);

      let selectedCategoryId = null;
      let matchedCategory = null;
      if (queryParams.category) {
        matchedCategory = allCategories.find(function (c) {
          return EventsAPI.slugify(c.name) === queryParams.category || c.id === queryParams.category;
        });
        if (matchedCategory) {
          selectedCategoryId = matchedCategory.id;
        }
      }

      updateHeading(matchedCategory, queryParams.search);
      toggleClearButton();

      const events = await EventsAPI.getEvents({
        categoryId: selectedCategoryId,
        search: queryParams.search,
        sort: queryParams.sort,
        upcomingOnly: true
      });

      if (!events.length) {
        const hasFilters = Boolean(queryParams.category || queryParams.search);
        EventUI.renderEmpty(
          gridEl,
          'No events found',
          hasFilters
            ? 'Try changing your search terms or clearing your category filters.'
            : 'No events are scheduled at the moment. Run backend/database/seed.sql in Supabase to insert sample events.',
          '<button type="button" class="button button-primary" id="empty-clear-btn" style="margin-top:12px;">Clear Filters</button>'
        );

        const emptyClearBtn = document.getElementById('empty-clear-btn');
        if (emptyClearBtn) {
          emptyClearBtn.addEventListener('click', clearAllFilters);
        }
        return;
      }

      gridEl.innerHTML = EventUI.renderEventCards(events);
    } catch (err) {
      console.error('[Events Page]', err);
      EventUI.renderError(
        gridEl,
        err.message || 'Unable to load events from Supabase. Please verify your database connection.',
        'Try Again',
        'Unable to Load Events'
      );
      EventUI.bindRetry(gridEl, loadEvents);
    }
  }

  function setupEventListeners() {
    if (filterEl) {
      filterEl.addEventListener('change', function () {
        const val = filterEl.value;
        const current = getQueryParams();
        updateQueryParams({
          category: val,
          search: current.search,
          sort: current.sort
        });
        loadEvents();
      });
    }

    if (sortEl) {
      sortEl.addEventListener('change', function () {
        const val = sortEl.value;
        const current = getQueryParams();
        updateQueryParams({
          category: current.category,
          search: current.search,
          sort: val
        });
        loadEvents();
      });
    }

    if (searchEl) {
      searchEl.addEventListener('input', function () {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(function () {
          const val = searchEl.value.trim();
          const current = getQueryParams();
          updateQueryParams({
            category: current.category,
            search: val,
            sort: current.sort
          });
          loadEvents();
        }, 350);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', clearAllFilters);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    setupEventListeners();
    loadEvents();
  });
})();
