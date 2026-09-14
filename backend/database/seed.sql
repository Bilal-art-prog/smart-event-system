-- =============================================================================
-- Smart Event Management System — Sample Seed Data
-- =============================================================================
-- Run AFTER schema.sql in Supabase SQL Editor.
-- Safe to re-run: uses ON CONFLICT DO NOTHING where applicable.
-- =============================================================================

INSERT INTO public.categories (name, description, image_url)
VALUES
  (
    'Technology',
    'Conferences, hackathons, and innovation summits shaping the digital future.',
    NULL
  ),
  (
    'Business',
    'Networking events, founder summits, and professional development workshops.',
    NULL
  ),
  (
    'Education',
    'Academic lectures, scientific symposiums, study abroad expos, and masterclasses.',
    NULL
  ),
  (
    'Sports',
    'Competitive marathons, national e-sports tournaments, and athletic championships.',
    NULL
  ),
  (
    'Entertainment',
    'Live concerts, performing arts festivals, stand-up comedy specials, and cinema.',
    NULL
  ),
  (
    'Workshops',
    'Hands-on learning sessions, skill-building bootcamps, and technical sprints.',
    NULL
  ),
  (
    'Conferences',
    'Multi-track annual conventions, keynote addresses, and industry leadership panels.',
    NULL
  ),
  (
    'Networking',
    'Tech mixers, angel investor roundtables, and career matchmaking lounges.',
    NULL
  )
ON CONFLICT (name) DO NOTHING;

-- Sample events (requires categories to exist first)
INSERT INTO public.events (
  title,
  description,
  category_id,
  date,
  time,
  location,
  venue,
  organizer,
  image_url,
  price,
  capacity,
  status
)
SELECT
  v.title,
  v.description,
  c.id,
  v.date,
  v.time::TIME,
  v.location,
  v.venue,
  v.organizer,
  NULL,
  v.price,
  v.capacity,
  'published'
FROM (
  VALUES
    (
      'Future of Digital & AI Summit 2026',
      'Pakistan’s premier gathering of artificial intelligence researchers, distributed systems architects, and engineering pioneers exploring autonomous agents, scalable cloud infrastructure, and frontier digital transformation.',
      'Technology',
      '2026-09-26',
      '09:30:00',
      'Convention Centre, Grand Hall A, Islamabad',
      'Convention Centre',
      'TechNext Innovations',
      0.00,
      250
    ),
    (
      'Founders Summit 2026',
      'Connect with venture capitalists, angel investors, and fellow entrepreneurs building high-growth technology startups across South Asia.',
      'Business',
      '2026-10-18',
      '09:00:00',
      'Serena Hotel, Islamabad',
      'Serena Hotel',
      'Startup Hub PK',
      49.99,
      800
    ),
    (
      'National Higher Education & EdTech Expo',
      'Explore top universities, international scholarships, and innovative educational technologies with over 60 participating institutions.',
      'Education',
      '2026-10-24',
      '10:00:00',
      'Pak-China Friendship Centre, Islamabad',
      'Pak-China Friendship Centre',
      'Global Edu Consortium',
      0.00,
      1200
    ),
    (
      'Islamabad City Half Marathon 2026',
      'Run through the scenic foothills of the Margalla Hills. Categories include 21K Half Marathon, 10K Challenge, and 5K Family Fun Run.',
      'Sports',
      '2026-11-01',
      '06:30:00',
      'F-9 Fatima Jinnah Park, Islamabad',
      'Fatima Jinnah Park',
      'Islamabad Runners Club',
      25.00,
      1500
    ),
    (
      'Echoes Live Music Festival',
      'An open-air evening music festival featuring leading contemporary and indie musicians under the stars.',
      'Entertainment',
      '2026-10-04',
      '19:30:00',
      'Lake View Park, Islamabad',
      'Lake View Amphitheatre',
      'Echo Events Co.',
      35.00,
      3500
    ),
    (
      'Building Resilient Microservices Hands-On',
      'A full-day interactive coding workshop on event-driven architecture, distributed tracing, and low-latency databases.',
      'Workshops',
      '2026-10-11',
      '10:00:00',
      'National Incubation Center, Islamabad',
      'National Incubation Center',
      'Cloud Native Collective',
      15.00,
      120
    ),
    (
      'South Asia Tech Leadership Conference',
      'Executive summit bringing together CTOs, engineering directors, and product leaders discussing the future of engineering management.',
      'Conferences',
      '2026-11-14',
      '09:00:00',
      'Marriott Hotel, Islamabad',
      'Marriott Hotel',
      'Tech Leadership Forum',
      99.00,
      450
    ),
    (
      'Founder & Angel Investor Speed Mixer',
      'Fast-paced structured networking evening connecting early-stage founders with accredited angel syndicates and mentors.',
      'Networking',
      '2026-10-30',
      '18:00:00',
      'The Hive Co-working, F-7, Islamabad',
      'The Hive Co-working',
      'PakAngels Network',
      0.00,
      100
    )
) AS v(title, description, category_name, date, time, location, venue, organizer, price, capacity)
JOIN public.categories c ON c.name = v.category_name
WHERE NOT EXISTS (
  SELECT 1 FROM public.events e WHERE e.title = v.title
);
