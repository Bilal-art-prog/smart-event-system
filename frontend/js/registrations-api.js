/**
 * User registrations — Supabase public.registrations
 */
(function (global) {
  'use strict';

  function isActiveStatus(status) {
    return status === 'pending' || status === 'confirmed' || status === 'waitlisted';
  }

  async function getUserRegistrations(userId) {
    const supabase = SmartEventsDB.getClient();
    const { data, error } = await supabase
      .from('registrations')
      .select('id, status, registration_date, event_id, events(*, categories(id, name))')
      .eq('user_id', userId)
      .order('registration_date', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  async function getRegistrationForEvent(userId, eventId) {
    const supabase = SmartEventsDB.getClient();
    const { data, error } = await supabase
      .from('registrations')
      .select('id, status, registration_date, event_id')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async function registerForEvent(userId, eventId, quantity) {
    if (!userId || !eventId) {
      throw new Error('User ID and Event ID are required for registration.');
    }
    const qty = Math.max(1, parseInt(quantity, 10) || 1);

    // 1. Check duplicate registration
    const existing = await getRegistrationForEvent(userId, eventId);

    if (existing && isActiveStatus(existing.status)) {
      return { alreadyRegistered: true, registration: existing, message: 'You are already registered for this event.' };
    }

    // 2. Check event seat capacity
    try {
      const seatsRemaining = await EventsAPI.getSeatsRemaining(eventId);
      if (seatsRemaining !== null && seatsRemaining < qty) {
        const fullErr = new Error(`Sorry, only ${seatsRemaining} seat(s) remaining for this event.`);
        fullErr.code = 'EVENT_FULL';
        throw fullErr;
      }
    } catch (err) {
      if (err.code === 'EVENT_FULL') throw err;
      console.warn('[RegistrationsAPI] Could not query seats remaining, proceeding with database insert:', err);
    }

    const supabase = SmartEventsDB.getClient();

    // 3. Re-activate previously cancelled registration or insert new row
    if (existing) {
      const { data, error } = await supabase
        .from('registrations')
        .update({
          status: 'confirmed',
          registration_date: new Date().toISOString()
        })
        .eq('id', existing.id)
        .select()
        .maybeSingle();

      if (error) throw error;
      return { alreadyRegistered: false, reActivated: true, registration: data };
    }

    const { data, error } = await supabase
      .from('registrations')
      .insert({
        user_id: userId,
        event_id: eventId,
        status: 'confirmed'
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return { alreadyRegistered: false, reActivated: false, registration: data };
  }

  async function cancelRegistration(registrationId) {
    if (!registrationId) {
      throw new Error('Registration ID is required.');
    }
    const supabase = SmartEventsDB.getClient();
    const { data, error } = await supabase
      .from('registrations')
      .update({ status: 'cancelled' })
      .eq('id', registrationId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  global.RegistrationsAPI = {
    isActiveStatus,
    getUserRegistrations,
    getRegistrationForEvent,
    registerForEvent,
    cancelRegistration
  };
})(window);
