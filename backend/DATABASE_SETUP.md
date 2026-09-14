# Supabase Database Setup — Smart Event Management System

This guide walks you through creating the Supabase project and applying the database schema for **profiles**, **categories**, **events**, and **registrations**.

---

## Entity relationships

```
auth.users (Supabase Auth)
     │
     │ 1:1
     ▼
 profiles ─────────────────────────────┐
     │                                 │
     │ 1:N                             │ 1:N
     ▼                                 ▼
registrations ◄──── N:1 ──── events ──── N:1 ──── categories
                (user_id)    (event_id)  (category_id)
```

| Table           | Primary key | Foreign keys                                      |
|-----------------|-------------|---------------------------------------------------|
| `profiles`      | `id`        | `id` → `auth.users.id`                            |
| `categories`    | `id`        | —                                                 |
| `events`        | `id`        | `category_id` → `categories.id`                   |
| `registrations` | `id`        | `user_id` → `profiles.id`, `event_id` → `events.id` |

---

## Step 1 — Create a Supabase project

1. Go to [https://supabase.com](https://supabase.com) and sign in (or create an account).
2. Click **New project**.
3. Choose your **Organization**.
4. Set:
   - **Project name:** `smart-event-management` (or any name you prefer)
   - **Database password:** a strong password — save it securely
   - **Region:** closest to your users
5. Click **Create new project** and wait until the project finishes provisioning (~2 minutes).

---

## Step 2 — Open the SQL Editor

1. In the left sidebar, open **SQL Editor**.
2. Click **New query**.
3. You will paste and run the schema script here.

---

## Step 3 — Run the schema SQL

1. Open the file `backend/database/schema.sql` from this repository.
2. Copy the **entire** contents.
3. Paste into the Supabase SQL Editor.
4. Click **Run** (or press `Ctrl+Enter` / `Cmd+Enter`).

You should see **Success. No rows returned** — that is expected for DDL statements.

### What this script creates

| Object | Purpose |
|--------|---------|
| `profiles` | User profile linked to Supabase Auth |
| `categories` | Event categories |
| `events` | Event listings with category FK |
| `registrations` | User ↔ event sign-ups |
| `handle_new_user()` trigger | Auto-creates a profile row on sign-up |
| RLS policies | Secures rows per user role |
| Indexes | Faster queries on common lookups |

---

## Step 4 — (Optional) Load sample data

1. Open `backend/database/seed.sql`.
2. Copy and paste into a **new** SQL Editor query.
3. Click **Run**.

This inserts four categories and three sample events matching the frontend demo content.

---

## Step 5 — Verify tables in Table Editor

1. Open **Table Editor** in the Supabase sidebar.
2. Confirm these tables exist:
   - `profiles`
   - `categories`
   - `events`
   - `registrations`
3. Click each table and review columns match the spec:

### profiles
| Column       | Type        |
|--------------|-------------|
| id           | uuid (PK, FK → auth.users) |
| full_name    | text        |
| email        | text        |
| role         | user_role enum |
| avatar_url   | text        |
| created_at   | timestamptz |

### categories
| Column       | Type        |
|--------------|-------------|
| id           | uuid (PK)   |
| name         | text        |
| description  | text        |
| image_url    | text        |
| created_at   | timestamptz |

### events
| Column       | Type        |
|--------------|-------------|
| id           | uuid (PK)   |
| title        | text        |
| description  | text        |
| category_id  | uuid (FK)   |
| date         | date        |
| time         | time        |
| location     | text        |
| organizer    | text        |
| image_url    | text        |
| capacity     | integer     |
| created_at   | timestamptz |

### registrations
| Column             | Type        |
|--------------------|-------------|
| id                 | uuid (PK)   |
| user_id            | uuid (FK)   |
| event_id           | uuid (FK)   |
| registration_date  | timestamptz |
| status             | registration_status enum |

---

## Step 6 — Configure Authentication

1. Go to **Authentication → Providers**.
2. Ensure **Email** is enabled (default).
3. Under **Authentication → URL Configuration**, set:
   - **Site URL:** your local dev URL, e.g. `http://127.0.0.1:5500` or your deployed domain
   - **Redirect URLs:** add paths used after login/register, e.g.:
     - `http://127.0.0.1:5500/frontend/login.html`
     - `http://127.0.0.1:5500/frontend/register.html`

When users register via `supabase.auth.signUp()`, the trigger automatically inserts a row into `profiles` using `full_name` from sign-up metadata.

---

## Step 7 — Copy API credentials

1. Go to **Project Settings → API**.
2. Copy and store:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY`

3. Copy `backend/supabase/config.example.env` to `backend/supabase/.env` (do not commit `.env`):

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
```

> Use the **anon** key in frontend/client code. Never expose the **service_role** key in browser code.

---

## Step 8 — Test the integration

### Test profile auto-creation

1. Go to **Authentication → Users → Add user** (or register through your app once wired).
2. After creating a user with email `test@example.com`, open **Table Editor → profiles**.
3. Confirm a matching profile row was created with `full_name` and `email`.

### Test a registration (SQL)

Replace the UUIDs with real values from your `profiles` and `events` tables:

```sql
INSERT INTO public.registrations (user_id, event_id, status)
VALUES (
  'YOUR_USER_UUID',
  'YOUR_EVENT_UUID',
  'confirmed'
);
```

### Test from JavaScript (browser console)

After loading the Supabase client (see `backend/supabase/client.js`):

```javascript
const { data, error } = await supabase
  .from('events')
  .select('*, categories(name)')
  .order('date', { ascending: true });

console.log(data, error);
```

---

## Common queries (for frontend integration later)

```sql
-- All upcoming events with category name
SELECT e.*, c.name AS category_name
FROM public.events e
LEFT JOIN public.categories c ON c.id = e.category_id
WHERE e.date >= CURRENT_DATE
ORDER BY e.date, e.time;

-- Events a user registered for
SELECT e.*, r.status, r.registration_date
FROM public.registrations r
JOIN public.events e ON e.id = r.event_id
WHERE r.user_id = auth.uid();

-- Remaining seats for an event
SELECT public.event_seats_remaining('YOUR_EVENT_UUID');
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `permission denied for table` | Confirm RLS policies ran; user must be authenticated for writes |
| Profile not created on sign-up | Re-run the `handle_new_user` trigger section in `schema.sql` |
| `events_date_not_past` constraint fails | Seed dates must be today or in the future — update `seed.sql` dates |
| Duplicate registration error | `UNIQUE(user_id, event_id)` — user already registered |

---

## Files in this backend folder

```
backend/
├── DATABASE_SETUP.md          ← this guide
├── database/
│   ├── schema.sql             ← main schema (run first)
│   └── seed.sql               ← optional sample data
└── supabase/
    ├── config.example.env     ← environment template
    └── client.js              ← Supabase JS client helper
```

Admin dashboard and frontend wiring are intentionally out of scope for this step.
