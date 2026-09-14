-- =============================================================================
-- Smart Event Management System — Supabase Database Schema
-- =============================================================================
-- Run this entire script in: Supabase Dashboard → SQL Editor → New query → Run
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Custom types
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('user', 'organizer', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'registration_status') THEN
    CREATE TYPE public.registration_status AS ENUM (
      'pending',
      'confirmed',
      'cancelled',
      'waitlisted'
    );
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- Linked to Supabase Auth (auth.users). One row per authenticated user.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  role        public.user_role NOT NULL DEFAULT 'user',
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT profiles_full_name_length CHECK (char_length(trim(full_name)) >= 2),
  CONSTRAINT profiles_email_format CHECK (email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$')
);

COMMENT ON TABLE public.profiles IS 'Extended user profile data linked to Supabase Auth users.';
COMMENT ON COLUMN public.profiles.id IS 'Matches auth.users.id';
COMMENT ON COLUMN public.profiles.role IS 'Access level: user, organizer, or admin';

-- ---------------------------------------------------------------------------
-- 2. categories
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT categories_name_length CHECK (char_length(trim(name)) >= 2)
);

COMMENT ON TABLE public.categories IS 'Event categories (Technology, Music, Business, etc.).';

-- ---------------------------------------------------------------------------
-- 3. events
-- category_id → categories.id
-- organizer stores display name; can later be replaced with organizer_id FK.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  description     TEXT,
  category_id     UUID REFERENCES public.categories (id) ON DELETE SET NULL,
  date            DATE NOT NULL DEFAULT CURRENT_DATE,
  time            TIME NOT NULL DEFAULT '09:00:00',
  event_date      DATE GENERATED ALWAYS AS (date) STORED,
  start_time      TIME GENERATED ALWAYS AS (time) STORED,
  end_time        TIME,
  location        TEXT NOT NULL,
  venue           TEXT,
  organizer       TEXT NOT NULL DEFAULT 'Smart Events',
  organizer_name  TEXT GENERATED ALWAYS AS (organizer) STORED,
  image_url       TEXT,
  price           NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  capacity        INTEGER NOT NULL DEFAULT 100 CHECK (capacity > 0),
  available_seats INTEGER,
  status          TEXT NOT NULL DEFAULT 'published',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT events_title_length CHECK (char_length(trim(title)) >= 3),
  CONSTRAINT events_location_length CHECK (char_length(trim(location)) >= 2)
);

COMMENT ON TABLE public.events IS 'Published events available for registration.';
COMMENT ON COLUMN public.events.category_id IS 'FK → categories.id';
COMMENT ON COLUMN public.events.capacity IS 'Maximum number of registrations allowed';

-- ---------------------------------------------------------------------------
-- 4. registrations
-- user_id → profiles.id, event_id → events.id
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.registrations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  event_id          UUID NOT NULL REFERENCES public.events (id) ON DELETE CASCADE,
  registration_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status            public.registration_status NOT NULL DEFAULT 'pending',

  CONSTRAINT registrations_unique_user_event UNIQUE (user_id, event_id)
);

COMMENT ON TABLE public.registrations IS 'User sign-ups for events.';
COMMENT ON COLUMN public.registrations.user_id IS 'FK → profiles.id';
COMMENT ON COLUMN public.registrations.event_id IS 'FK → events.id';

-- ---------------------------------------------------------------------------
-- Indexes (query performance)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

CREATE INDEX IF NOT EXISTS idx_events_category_id ON public.events (category_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON public.events (date);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON public.events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_registrations_user_id ON public.registrations (user_id);
CREATE INDEX IF NOT EXISTS idx_registrations_event_id ON public.registrations (event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_status ON public.registrations (status);

-- ---------------------------------------------------------------------------
-- Auto-create profile when a new auth user signs up
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), 'New User'),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'user'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name  = EXCLUDED.full_name,
    email      = EXCLUDED.email,
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Helper: count confirmed registrations vs event capacity
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.event_seats_remaining(p_event_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
  SELECT e.capacity - COUNT(r.id)::INTEGER
  FROM public.events e
  LEFT JOIN public.registrations r
    ON r.event_id = e.id
   AND r.status IN ('pending', 'confirmed')
  WHERE e.id = p_event_id
  GROUP BY e.capacity;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- categories policies (public read; admin write — extend when admin dashboard exists)
DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;
CREATE POLICY "Categories are viewable by everyone"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Organizers and admins can manage categories" ON public.categories;
CREATE POLICY "Organizers and admins can manage categories"
  ON public.categories FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('organizer', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('organizer', 'admin')
    )
  );

-- events policies
DROP POLICY IF EXISTS "Events are viewable by everyone" ON public.events;
CREATE POLICY "Events are viewable by everyone"
  ON public.events FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Organizers and admins can manage events" ON public.events;
CREATE POLICY "Organizers and admins can manage events"
  ON public.events FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('organizer', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('organizer', 'admin')
    )
  );

-- registrations policies
DROP POLICY IF EXISTS "Users can view own registrations" ON public.registrations;
CREATE POLICY "Users can view own registrations"
  ON public.registrations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Organizers and admins can view all registrations" ON public.registrations;
CREATE POLICY "Organizers and admins can view all registrations"
  ON public.registrations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('organizer', 'admin')
    )
  );

DROP POLICY IF EXISTS "Users can register for events" ON public.registrations;
CREATE POLICY "Users can register for events"
  ON public.registrations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own registrations" ON public.registrations;
CREATE POLICY "Users can update own registrations"
  ON public.registrations FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can cancel own registrations" ON public.registrations;
CREATE POLICY "Users can cancel own registrations"
  ON public.registrations FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update all registrations" ON public.registrations;
CREATE POLICY "Admins can update all registrations"
  ON public.registrations FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'admin'
    )
  );

-- ---------------------------------------------------------------------------
-- Grants (Supabase authenticated / anon roles)
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.profiles, public.categories, public.events TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.registrations TO authenticated;
GRANT ALL ON public.categories, public.events TO authenticated;
GRANT EXECUTE ON FUNCTION public.event_seats_remaining(UUID) TO anon, authenticated;
