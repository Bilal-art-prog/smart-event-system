/**
 * Supabase public configuration (FRONTEND — anon key only)
 *
 * SETUP:
 * 1. Copy this file to: frontend/js/supabase-config.js
 * 2. Replace placeholders with values from Supabase Dashboard → Project Settings → API
 * 3. Never commit supabase-config.js — it is listed in .gitignore
 *
 * SECURITY:
 * - Use ONLY the "anon public" key here (safe for browser use with RLS enabled).
 * - NEVER put the service_role key in any frontend file.
 */

window.SMART_EVENTS_SUPABASE = {
  url: 'https://YOUR_PROJECT_REF.supabase.co',
  anonKey: 'YOUR_ANON_PUBLIC_KEY'
};
