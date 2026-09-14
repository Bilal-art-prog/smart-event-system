/**
 * Supabase data access for events and categories (read-only, anon key).
 */
(function (global) {
  'use strict';

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  async function getCategories() {
    const supabase = SmartEventsDB.getClient();
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, description, image_url, created_at')
      .order('name');

    if (error) throw error;
    return data || [];
  }

  function normalizeEvent(e) {
    if (!e) return e;
    return {
      ...e,
      date: e.date || e.event_date || todayISO(),
      time: e.time || e.start_time || '09:00:00',
      organizer: e.organizer || e.organizer_name || 'Smart Events',
      venue: e.venue || e.location || '',
      price: e.price != null ? Number(e.price) : 0,
      available_seats: e.available_seats != null ? Number(e.available_seats) : e.capacity
    };
  }

  async function getEvents(options) {
    const opts = options || {};
    const supabase = SmartEventsDB.getClient();

    let query = supabase
      .from('events')
      .select('*, categories(id, name)');

    if (opts.upcomingOnly !== false) {
      query = query.gte('date', todayISO());
    }

    if (opts.categoryId) {
      query = query.eq('category_id', opts.categoryId);
    }

    if (opts.search) {
      const s = String(opts.search).trim();
      if (s) {
        query = query.or(`title.ilike.%${s}%,description.ilike.%${s}%,location.ilike.%${s}%`);
      }
    }

    // Apply sorting
    switch (opts.sort) {
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      case 'upcoming':
      default:
        query = query
          .order('date', { ascending: true })
          .order('time', { ascending: true });
        break;
    }

    if (opts.limit) {
      query = query.limit(opts.limit);
    }

    const { data, error } = await query;
    if (error) throw error;

    let results = (data || []).map(normalizeEvent);

    // Client-side search fallback if search returned no items due to query syntax
    if (opts.search && !results.length) {
      const term = String(opts.search).toLowerCase().trim();
      const allRes = await supabase.from('events').select('*, categories(id, name)');
      if (allRes.data) {
        results = allRes.data
          .map(normalizeEvent)
          .filter(e =>
            (!opts.categoryId || e.category_id === opts.categoryId) &&
            ((e.title && e.title.toLowerCase().includes(term)) ||
            (e.description && e.description.toLowerCase().includes(term)) ||
            (e.location && e.location.toLowerCase().includes(term)) ||
            (e.venue && e.venue.toLowerCase().includes(term)))
          );
      }
    }

    return results;
  }

  async function getEventsByCategorySlug(slug) {
    const categories = await getCategories();
    const match = categories.find(function (c) {
      return slugify(c.name) === slug;
    });
    if (!match) return { category: null, events: [] };
    const events = await getEvents({ categoryId: match.id });
    return { category: match, events: events };
  }

  async function getEventById(eventId) {
    const supabase = SmartEventsDB.getClient();
    const { data, error } = await supabase
      .from('events')
      .select('*, categories(id, name, description)')
      .eq('id', eventId)
      .maybeSingle();

    if (error) throw error;
    return normalizeEvent(data);
  }

  async function getSeatsRemaining(eventId) {
    const supabase = SmartEventsDB.getClient();
    const { data, error } = await supabase.rpc('event_seats_remaining', {
      p_event_id: eventId
    });

    if (error) throw error;
    return typeof data === 'number' ? data : null;
  }

  async function getRelatedEvents(categoryId, excludeEventId, limit) {
    if (!categoryId) return [];
    const supabase = SmartEventsDB.getClient();
    let query = supabase
      .from('events')
      .select('*, categories(id, name)')
      .eq('category_id', categoryId)
      .gte('date', todayISO())
      .order('date', { ascending: true })
      .limit(limit || 3);

    if (excludeEventId) {
      query = query.neq('id', excludeEventId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(normalizeEvent);
  }

  async function getCategoryEventCounts() {
    const [categories, events] = await Promise.all([
      getCategories(),
      getEvents({ upcomingOnly: false })
    ]);

    const counts = {};
    events.forEach(function (event) {
      if (event.category_id) {
        counts[event.category_id] = (counts[event.category_id] || 0) + 1;
      }
    });

    return categories.map(function (category) {
      return {
        ...category,
        event_count: counts[category.id] || 0
      };
    });
  }

  global.EventsAPI = {
    slugify,
    getCategories,
    getEvents,
    getEventsByCategorySlug,
    getEventById,
    getSeatsRemaining,
    getRelatedEvents,
    getCategoryEventCounts
  };
})(window);
