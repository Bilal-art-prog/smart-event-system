# Smart Event Management System

Frontend foundation built with:
- HTML5
- CSS3
- Vanilla JavaScript

## Structure

All requested frontend pages are included and connected to `css/style.css` and `js/main.js`.

## Backend (Supabase)

Database schema and setup guide live in `backend/`:

- `backend/database/schema.sql` — tables, relationships, RLS, auth trigger
- `backend/database/seed.sql` — optional sample categories and events
- `backend/DATABASE_SETUP.md` — step-by-step Supabase setup instructions
- `backend/supabase/client.js` — JS client helper

## Authentication

Login and Register are connected to **Supabase Auth**.

1. Copy `frontend/js/supabase-config.example.js` to `frontend/js/supabase-config.js`
2. Paste your **Project URL** and **anon public** key (never the service_role key)
3. Run `backend/database/schema.sql` so the `profiles` table and `handle_new_user` trigger exist
4. Open `frontend/register.html` and create an account, then sign in on `frontend/login.html`

Protected pages live in `frontend/dashboard/` (`dashboard.html`, `registrations.html`, `profile.html`) and redirect unauthenticated visitors to login.

Logout is available from the dashboard and from the navbar Sign Out control after login.

## Open in VS Code

Open the `smart-event-management-system` folder in Visual Studio Code, then open `frontend/index.html` in your browser.
