/**
 * Admin data access (anon key + RLS). Mutations only succeed for admin sessions.
 */
(function (global) {
  'use strict';

  function client() {
    return SmartEventsDB.getClient();
  }

  function throwIf(error) {
    if (error) {
      var err = new Error(error.message || 'Request failed');
      err.code = error.code;
      throw err;
    }
  }

  async function listEvents() {
    var result = await client()
      .from('events')
      .select('*, categories(id, name)')
      .order('date', { ascending: true })
      .order('time', { ascending: true });
    throwIf(result.error);
    return result.data || [];
  }

  async function getEvent(id) {
    var result = await client()
      .from('events')
      .select('*, categories(id, name)')
      .eq('id', id)
      .maybeSingle();
    throwIf(result.error);
    return result.data;
  }

  async function createEvent(payload) {
    var result = await client()
      .from('events')
      .insert(payload)
      .select()
      .maybeSingle();
    throwIf(result.error);
    return result.data;
  }

  async function updateEvent(id, payload) {
    var result = await client()
      .from('events')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();
    throwIf(result.error);
    return result.data;
  }

  async function deleteEvent(id) {
    var result = await client().from('events').delete().eq('id', id);
    throwIf(result.error);
    return true;
  }

  async function listCategories() {
    var result = await client()
      .from('categories')
      .select('id, name, description, image_url, created_at')
      .order('name');
    throwIf(result.error);
    return result.data || [];
  }

  async function createCategory(payload) {
    var result = await client()
      .from('categories')
      .insert(payload)
      .select()
      .maybeSingle();
    throwIf(result.error);
    return result.data;
  }

  async function updateCategory(id, payload) {
    var result = await client()
      .from('categories')
      .update(payload)
      .eq('id', id)
      .select()
      .maybeSingle();
    throwIf(result.error);
    return result.data;
  }

  async function deleteCategory(id) {
    var result = await client().from('categories').delete().eq('id', id);
    throwIf(result.error);
    return true;
  }

  async function listRegistrations() {
    var result = await client()
      .from('registrations')
      .select('id, status, registration_date, user_id, event_id, profiles!user_id(full_name, email), events(title, date, location)')
      .order('registration_date', { ascending: false });
    throwIf(result.error);
    return result.data || [];
  }

  async function updateRegistrationStatus(id, status) {
    var result = await client()
      .from('registrations')
      .update({ status: status })
      .eq('id', id)
      .select()
      .maybeSingle();
    throwIf(result.error);
    return result.data;
  }

  async function listUsers() {
    var result = await client()
      .from('profiles')
      .select('id, full_name, email, role, avatar_url, created_at')
      .order('created_at', { ascending: false });
    throwIf(result.error);
    return result.data || [];
  }

  global.AdminAPI = {
    listEvents,
    getEvent,
    createEvent,
    updateEvent,
    deleteEvent,
    listCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    listRegistrations,
    updateRegistrationStatus,
    listUsers
  };
})(window);
