/**
 * Smart Events Authentication Module (Supabase Auth)
 *
 * - Register: auth.signUp + corresponding profiles row
 * - Login: auth.signInWithPassword + persisted session
 * - Logout: auth.signOut
 * - requireAuth(): protect dashboard pages
 */
(function (global) {
  'use strict';

  function getClient() {
    return SmartEventsDB.getClient();
  }

  function isConfigured() {
    return SmartEventsDB.isConfigured();
  }

  function friendlyAuthError(error, fallback) {
    const raw = (error && error.message) ? String(error.message) : '';
    const lower = raw.toLowerCase();

    if (
      lower.includes('invalid login credentials') ||
      lower.includes('invalid grant') ||
      lower.includes('invalid_credentials')
    ) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Your email has not been confirmed yet. Check your inbox for the confirmation link.';
    }
    if (lower.includes('already registered') || lower.includes('user already exists') || lower.includes('already been registered')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (lower.includes('password')) {
      return 'Password does not meet requirements. Please choose a stronger password.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    if (lower.includes('network') || lower.includes('failed to fetch')) {
      return 'Network error. Check your connection and try again.';
    }

    return raw || fallback;
  }

  async function getSession() {
    if (!isConfigured()) return null;
    try {
      const { data, error } = await getClient().auth.getSession();
      if (error) throw error;
      return data.session;
    } catch (err) {
      console.warn('[Auth] getSession error:', err);
      return null;
    }
  }

  async function getUser() {
    if (!isConfigured()) return null;
    try {
      const { data, error } = await getClient().auth.getUser();
      if (error) throw error;
      return data.user;
    } catch (err) {
      console.warn('[Auth] getUser error:', err);
      return null;
    }
  }

  async function getProfile(userId) {
    if (!isConfigured()) return null;
    try {
      const uid = userId || (await getUser())?.id;
      if (!uid) return null;
      const { data, error } = await getClient()
        .from('profiles')
        .select('id, full_name, email, role, avatar_url, created_at')
        .eq('id', uid)
        .maybeSingle();
      if (error) throw error;
      return data;
    } catch (err) {
      console.warn('[Auth] getProfile error:', err);
      return null;
    }
  }

  /**
   * Creates or updates the public.profiles row for an authenticated user.
   * Complements the database trigger handle_new_user().
   */
  async function ensureProfile(user, fullName) {
    if (!user || !user.id) return null;

    const email = user.email || '';
    const nameFromMeta = user.user_metadata && user.user_metadata.full_name;
    const name = String(fullName || nameFromMeta || '').trim() || 'New User';

    const existing = await getProfile(user.id);
    if (existing) {
      const updates = {};
      if (name && existing.full_name !== name && fullName) updates.full_name = name;
      if (email && existing.email !== email) updates.email = email;
      if (!Object.keys(updates).length) return existing;

      const { data, error } = await getClient()
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select()
        .maybeSingle();

      if (error) {
        console.warn('[Auth] Profile update notice:', error);
        return existing;
      }
      return data || existing;
    }

    const { data, error } = await getClient()
      .from('profiles')
      .upsert({
        id: user.id,
        full_name: name,
        email: email,
        role: 'user'
      }, { onConflict: 'id' })
      .select()
      .maybeSingle();

    if (error) {
      console.warn('[Auth] Profile upsert notice (trigger may have created it):', error);
      return getProfile(user.id);
    }

    return data;
  }

  async function signUp({ email, password, fullName }) {
    if (!isConfigured()) {
      return {
        success: false,
        message: 'Supabase is not configured. Add your Project URL and anon key in frontend/js/supabase-config.js.'
      };
    }

    const trimmedEmail = String(email || '').trim();
    const trimmedName = String(fullName || '').trim();

    try {
      const { data, error } = await getClient().auth.signUp({
        email: trimmedEmail,
        password: password,
        options: {
          data: {
            full_name: trimmedName,
            role: 'user'
          }
        }
      });

      if (error) {
        return { success: false, message: friendlyAuthError(error, 'Registration failed. Please try again.') };
      }

      const user = data.user;
      const session = data.session;

      // Duplicate email: Supabase may return a user with no identities
      if (user && (!user.identities || user.identities.length === 0)) {
        return {
          success: false,
          message: 'An account with this email already exists. Please sign in instead.'
        };
      }

      if (user && session) {
        await ensureProfile(user, trimmedName);
      }

      const requiresEmailConfirmation = Boolean(user && !session);

      return {
        success: true,
        user: user,
        session: session,
        requiresEmailConfirmation: requiresEmailConfirmation
      };
    } catch (err) {
      return {
        success: false,
        message: friendlyAuthError(err, 'Registration failed. Please try again.')
      };
    }
  }

  async function signIn({ email, password, remember }) {
    if (!isConfigured()) {
      return {
        success: false,
        message: 'Supabase is not configured. Add your Project URL and anon key in frontend/js/supabase-config.js.'
      };
    }

    const trimmedEmail = String(email || '').trim();

    if (typeof SmartEventsDB.setRememberMe === 'function') {
      SmartEventsDB.setRememberMe(remember !== false);
    }

    try {
      const { data, error } = await getClient().auth.signInWithPassword({
        email: trimmedEmail,
        password: password
      });

      if (error) {
        return {
          success: false,
          message: friendlyAuthError(error, 'Invalid email or password. Please try again.')
        };
      }

      if (data.user) {
        await ensureProfile(data.user);
      }

      return {
        success: true,
        user: data.user,
        session: data.session
      };
    } catch (err) {
      return {
        success: false,
        message: friendlyAuthError(err, 'Login failed. Please check your connection and try again.')
      };
    }
  }

  function inDashboardFolder() {
    return /\/dashboard(\/|$)/.test(String(window.location.pathname || '').replace(/\\/g, '/'));
  }

  function inAdminFolder() {
    return /\/admin(\/|$)/.test(String(window.location.pathname || '').replace(/\\/g, '/'));
  }

  function getPaths() {
    const nested = inDashboardFolder() || inAdminFolder();
    return {
      root: nested ? '../' : '',
      login: nested ? '../login.html' : 'login.html',
      register: nested ? '../register.html' : 'register.html',
      dashboard: inAdminFolder() ? '../dashboard/dashboard.html' : (inDashboardFolder() ? 'dashboard.html' : 'dashboard/dashboard.html'),
      registrations: inDashboardFolder() ? 'registrations.html' : 'dashboard/registrations.html',
      profile: inDashboardFolder() ? 'profile.html' : 'dashboard/profile.html',
      events: nested ? '../events.html' : 'events.html',
      admin: inAdminFolder() ? 'dashboard.html' : 'admin/dashboard.html'
    };
  }

  function normalizeDashboardRedirect(value) {
    if (!value) return 'dashboard/dashboard.html';
    if (value === 'dashboard.html') return 'dashboard/dashboard.html';
    return value;
  }

  function getCurrentRedirect() {
    const file = window.location.pathname.split('/').pop() || 'dashboard.html';
    if (inAdminFolder()) return 'admin/' + file;
    if (inDashboardFolder()) return 'dashboard/' + file;
    return normalizeDashboardRedirect(file);
  }

  async function updateProfile({ fullName, avatarUrl }) {
    if (!isConfigured()) {
      return { success: false, message: 'Supabase is not configured.' };
    }

    const user = await getUser();
    if (!user) {
      return { success: false, message: 'You must be signed in to update your profile.' };
    }

    const trimmedName = String(fullName || '').trim();
    if (trimmedName.length < 2) {
      return { success: false, message: 'Full name must be at least 2 characters.' };
    }

    const payload = { full_name: trimmedName };
    if (typeof avatarUrl === 'string') {
      payload.avatar_url = avatarUrl.trim() || null;
    }

    try {
      const existing = await getProfile(user.id);
      let query;

      if (existing) {
        query = getClient().from('profiles').update(payload).eq('id', user.id);
      } else {
        query = getClient().from('profiles').upsert({
          id: user.id,
          email: user.email,
          role: 'user',
          ...payload
        }, { onConflict: 'id' });
      }

      const { data, error } = await query.select().maybeSingle();

      if (error) {
        return { success: false, message: error.message || 'Could not update profile.' };
      }

      await getClient().auth.updateUser({
        data: { full_name: trimmedName }
      });

      return { success: true, profile: data };
    } catch (err) {
      return { success: false, message: err.message || 'Could not update profile.' };
    }
  }

  async function signOut() {
    if (isConfigured()) {
      try {
        await getClient().auth.signOut();
      } catch (err) {
        console.warn('[Auth] Sign out error:', err);
      }
    }
    window.location.href = getPaths().login + '?logged_out=1';
  }

  async function requireAuth(redirectUrl) {
    const current = normalizeDashboardRedirect(redirectUrl || getCurrentRedirect());
    const loginUrl = getPaths().login + '?redirect=' + encodeURIComponent(current);

    if (!isConfigured()) {
      window.location.href = loginUrl + '&session_expired=1';
      return false;
    }

    const session = await getSession();
    if (!session || !session.user) {
      window.location.href = loginUrl;
      return false;
    }

    return session;
  }

  async function redirectIfAuthenticated(destination) {
    if (!isConfigured()) return false;
    const session = await getSession();
    if (session) {
      window.location.href = destination || getPaths().dashboard;
      return true;
    }
    return false;
  }

  function updateNavForAuth(user, profile) {
    const navLinks = document.querySelector('.nav-links');
    if (!navLinks || !user) return;

    const loginLinks = navLinks.querySelectorAll('a[href="login.html"], a[href="../login.html"], a[href="register.html"], a[href="../register.html"]');
    const displayName = (profile && profile.full_name) || (user.user_metadata && user.user_metadata.full_name) || user.email || 'Dashboard';
    const shortName = String(displayName).split(' ')[0];
    const dashHref = getPaths().dashboard;

    loginLinks.forEach(function (link) {
      const href = link.getAttribute('href') || '';
      if (href.indexOf('login.html') !== -1) {
        link.setAttribute('href', dashHref);
        link.textContent = 'Dashboard';
      } else if (href.indexOf('register.html') !== -1) {
        link.setAttribute('href', '#');
        link.className = 'nav-button nav-logout-btn';
        link.innerHTML = 'Sign Out <span style="font-size:0.75rem;opacity:0.8">(' + (shortName || 'User') + ')</span>';
        link.addEventListener('click', function (e) {
          e.preventDefault();
          signOut();
        });
      }
    });
  }

  async function initNavbarAuth() {
    if (!isConfigured()) return;
    try {
      const session = await getSession();
      if (session && session.user) {
        const profile = await getProfile(session.user.id);
        updateNavForAuth(session.user, profile);
      }
    } catch (e) {
      // Ignored if network issue
    }
  }

  document.addEventListener('DOMContentLoaded', initNavbarAuth);

  global.SmartEventsAuth = {
    isConfigured,
    getSession,
    getUser,
    getProfile,
    ensureProfile,
    updateProfile,
    signUp,
    signIn,
    signOut,
    requireAuth,
    redirectIfAuthenticated,
    initNavbarAuth,
    getPaths,
    normalizeDashboardRedirect
  };
})(window);
