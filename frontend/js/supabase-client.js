/**
 * Supabase browser client — Auth + public data (anon key only, never service_role).
 * Requires: @supabase/supabase-js CDN + supabase-config.js
 */
(function (global) {
  'use strict';

  const REMEMBER_KEY = 'smart_events_remember';
  let cachedClient = null;

  function getConfig() {
    let config = global.SMART_EVENTS_SUPABASE;

    if (!config || !config.url || !config.anonKey || config.url.includes('YOUR_PROJECT_REF') || config.anonKey.includes('YOUR_ANON')) {
      try {
        const localUrl = localStorage.getItem('SMART_EVENTS_SUPABASE_URL');
        const localKey = localStorage.getItem('SMART_EVENTS_SUPABASE_ANON_KEY');
        if (localUrl && localKey && !localUrl.includes('YOUR_PROJECT_REF')) {
          config = { url: localUrl, anonKey: localKey };
        }
      } catch (e) {
        // localStorage might be unavailable in private browsing
      }
    }

    if (!config || !config.url || !config.anonKey) {
      return null;
    }
    const cleanUrl = String(config.url).trim();
    const cleanKey = String(config.anonKey).trim();
    if (
      cleanUrl.includes('YOUR_PROJECT_REF') ||
      cleanKey.includes('YOUR_ANON')
    ) {
      return null;
    }
    return { url: cleanUrl, anonKey: cleanKey };
  }

  function isConfigured() {
    return getConfig() !== null;
  }

  function getRememberMe() {
    try {
      return localStorage.getItem(REMEMBER_KEY) !== '0';
    } catch (e) {
      return true;
    }
  }

  function setRememberMe(remember) {
    try {
      localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
    } catch (e) {
      // ignore
    }
    resetClient();
  }

  function getAuthStorage() {
    try {
      return getRememberMe() ? global.localStorage : global.sessionStorage;
    } catch (e) {
      return global.localStorage;
    }
  }

  function resetClient() {
    cachedClient = null;
  }

  function getClient() {
    if (cachedClient) return cachedClient;

    const config = getConfig();
    if (!config) {
      throw new Error(
        'Supabase is not configured. Copy frontend/js/supabase-config.example.js to supabase-config.js and add your Project URL and anon key.'
      );
    }

    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      throw new Error('Supabase JS library is not loaded.');
    }

    cachedClient = global.supabase.createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: getAuthStorage()
      }
    });
    return cachedClient;
  }

  global.SmartEventsDB = {
    isConfigured,
    getClient,
    getConfig,
    getRememberMe,
    setRememberMe,
    resetClient
  };
})(window);
