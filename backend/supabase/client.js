/**
 * Supabase client helper — Smart Event Management System
 *
 * Usage (browser, after including the Supabase CDN script):
 *
 *   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
 *   <script src="../../backend/supabase/client.js"></script>
 *   <script>
 *     const supabase = SmartEventsSupabase.createClient({
 *       url: 'YOUR_SUPABASE_URL',
 *       anonKey: 'YOUR_SUPABASE_ANON_KEY'
 *     });
 *   </script>
 *
 * Or load credentials from a config object set before this script runs:
 *   window.SMART_EVENTS_SUPABASE = { url: '...', anonKey: '...' };
 */

(function (global) {
  'use strict';

  const TABLE = {
    PROFILES: 'profiles',
    CATEGORIES: 'categories',
    EVENTS: 'events',
    REGISTRATIONS: 'registrations'
  };

  function createClient(options) {
    const config = options || global.SMART_EVENTS_SUPABASE || {};
    const url = config.url || config.supabaseUrl;
    const anonKey = config.anonKey || config.supabaseAnonKey;

    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      throw new Error(
        'Supabase JS library not loaded. Add: https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
      );
    }

    if (!url || !anonKey) {
      throw new Error(
        'Missing Supabase credentials. Pass { url, anonKey } or set window.SMART_EVENTS_SUPABASE.'
      );
    }

    const client = global.supabase.createClient(url, anonKey);

    return {
      client,
      auth: client.auth,
      from: client.from.bind(client),

      /** Auth helpers — maps to frontend login/register forms */
      async signUp({ email, password, fullName }) {
        return client.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName }
          }
        });
      },

      async signIn({ email, password }) {
        return client.auth.signInWithPassword({ email, password });
      },

      async signOut() {
        return client.auth.signOut();
      },

      async resetPassword(email, redirectTo) {
        return client.auth.resetPasswordForEmail(email, { redirectTo });
      },

      async getSession() {
        return client.auth.getSession();
      },

      /** Data helpers */
      async getProfile(userId) {
        return client
          .from(TABLE.PROFILES)
          .select('id, full_name, email, role, avatar_url, created_at')
          .eq('id', userId)
          .maybeSingle();
      },

      async getCategories() {
        return client
          .from(TABLE.CATEGORIES)
          .select('id, name, description, image_url, created_at')
          .order('name');
      },

      async getEvents({ categoryId, upcomingOnly = true } = {}) {
        let query = client
          .from(TABLE.EVENTS)
          .select('*, categories(id, name)')
          .order('date', { ascending: true });

        if (upcomingOnly) {
          query = query.gte('date', new Date().toISOString().slice(0, 10));
        }

        if (categoryId) {
          query = query.eq('category_id', categoryId);
        }

        return query;
      },

      async getEventById(eventId) {
        return client
          .from(TABLE.EVENTS)
          .select('*, categories(id, name, description)')
          .eq('id', eventId)
          .maybeSingle();
      },

      async getUserRegistrations(userId) {
        return client
          .from(TABLE.REGISTRATIONS)
          .select('*, events(*)')
          .eq('user_id', userId)
          .order('registration_date', { ascending: false });
      },

      async registerForEvent({ userId, eventId, status = 'pending' }) {
        return client
          .from(TABLE.REGISTRATIONS)
          .insert({
            user_id: userId,
            event_id: eventId,
            status
          })
          .select()
          .single();
      },

      async updateRegistrationStatus(registrationId, status) {
        return client
          .from(TABLE.REGISTRATIONS)
          .update({ status })
          .eq('id', registrationId)
          .select()
          .single();
      }
    };
  }

  global.SmartEventsSupabase = {
    createClient,
    TABLE
  };
})(typeof window !== 'undefined' ? window : globalThis);
