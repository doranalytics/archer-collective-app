-- Archer Collective member app: local SQLite schema (demo data only).
-- Times are stored as ISO-8601 UTC text. Each event is shown in its chapter's time zone.
-- Money is stored in cents.

PRAGMA foreign_keys = ON;

-- Cities the club runs in. Members see events for their home cities.
CREATE TABLE chapters (
  id          INTEGER PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,             -- "Los Angeles"
  timezone    TEXT NOT NULL,             -- IANA, e.g. America/Los_Angeles
  is_active   INTEGER NOT NULL DEFAULT 1
);

-- Experience categories from Gina's doc (also used as member interests).
CREATE TABLE categories (
  id    INTEGER PRIMARY KEY,
  slug  TEXT NOT NULL UNIQUE,
  name  TEXT NOT NULL
);

-- One row per person. Each partner in a couple has their own account (partner_id links them).
-- No onboarding in the app: accounts are created when Gina approves an application on the website.
CREATE TABLE members (
  id                 INTEGER PRIMARY KEY,
  role               TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin')),
  first_name         TEXT NOT NULL,
  last_name          TEXT NOT NULL,
  email              TEXT NOT NULL UNIQUE,
  phone              TEXT,                         -- for two-step sign-in codes
  password_hash      TEXT,                         -- demo: all accounts share one password (see README)
  birth_year         INTEGER,
  bio                TEXT,
  occupation         TEXT,
  avatar_path        TEXT,                         -- local file under public/, e.g. avatars/w-12.jpg
  avatar_source_url  TEXT,                         -- where the placeholder photo came from
  relationship       TEXT NOT NULL DEFAULT 'uncoupled' CHECK (relationship IN ('uncoupled','coupled')),
  partner_id         INTEGER REFERENCES members(id),
  primary_chapter_id INTEGER REFERENCES chapters(id),
  status             TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','ended')),
  verified_at        TEXT,                         -- verification happens offline; admin just marks it
  confidentiality_signed_at TEXT,
  code_of_conduct_accepted_at TEXT,
  joined_at          TEXT NOT NULL,
  referred_by_id     INTEGER REFERENCES members(id),
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- A member can call several cities home.
CREATE TABLE member_home_cities (
  member_id  INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  chapter_id INTEGER NOT NULL REFERENCES chapters(id),
  PRIMARY KEY (member_id, chapter_id)
);

CREATE TABLE member_interests (
  member_id   INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  PRIMARY KEY (member_id, category_id)
);

-- What other members can see.
CREATE TABLE privacy_settings (
  member_id         INTEGER PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  show_photo        INTEGER NOT NULL DEFAULT 1,
  show_home_cities  INTEGER NOT NULL DEFAULT 1,
  show_interests    INTEGER NOT NULL DEFAULT 1,
  hide_from_roster  INTEGER NOT NULL DEFAULT 0
);

-- Shared only with the admin and venues, never with other members.
CREATE TABLE member_care_notes (
  member_id      INTEGER PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  dietary        TEXT,
  accessibility  TEXT
);

CREATE TABLE notification_prefs (
  member_id          INTEGER PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  new_events         INTEGER NOT NULL DEFAULT 1,
  event_reminders    INTEGER NOT NULL DEFAULT 1,
  waitlist_openings  INTEGER NOT NULL DEFAULT 1,
  club_letters       INTEGER NOT NULL DEFAULT 1,
  attendance_nudges  INTEGER NOT NULL DEFAULT 1
);

-- Experiences. host_member_id is set for member-hosted gatherings (Phase 2).
CREATE TABLE events (
  id                         INTEGER PRIMARY KEY,
  chapter_id                 INTEGER NOT NULL REFERENCES chapters(id),
  category_id                INTEGER NOT NULL REFERENCES categories(id),
  title                      TEXT NOT NULL,
  summary                    TEXT,
  description                TEXT,
  starts_at                  TEXT NOT NULL,   -- UTC
  ends_at                    TEXT NOT NULL,   -- UTC
  venue_name                 TEXT,
  venue_address              TEXT,
  venue_lat                  REAL,
  venue_lng                  REAL,
  price_cents                INTEGER NOT NULL DEFAULT 0,
  capacity                   INTEGER NOT NULL,
  dress_code                 TEXT,
  cancellation_deadline_hours INTEGER NOT NULL DEFAULT 72,
  refund_rule                TEXT NOT NULL DEFAULT 'full_before_deadline'
                             CHECK (refund_rule IN ('full_before_deadline','credit_only','none')),
  status                     TEXT NOT NULL DEFAULT 'published'
                             CHECK (status IN ('draft','pending_approval','published','cancelled')),
  host_member_id             INTEGER REFERENCES members(id),
  created_by_id              INTEGER REFERENCES members(id),
  published_at               TEXT,
  created_at                 TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX idx_events_chapter_start ON events(chapter_id, starts_at);

-- One reservation is for one member only (no guests on a reservation).
CREATE TABLE reservations (
  id                 INTEGER PRIMARY KEY,
  event_id           INTEGER NOT NULL REFERENCES events(id),
  member_id          INTEGER NOT NULL REFERENCES members(id),
  status             TEXT NOT NULL DEFAULT 'confirmed'
                     CHECK (status IN ('confirmed','cancelled','no_show')),
  show_on_attendee_list INTEGER NOT NULL DEFAULT 1,
  reserved_at        TEXT NOT NULL,
  cancelled_at       TEXT,
  checked_in_at      TEXT,           -- check-in is what counts toward 3 per quarter
  check_in_method    TEXT CHECK (check_in_method IN ('qr','admin')),
  UNIQUE (event_id, member_id)
);
CREATE INDEX idx_reservations_member ON reservations(member_id);

CREATE TABLE waitlist_entries (
  id          INTEGER PRIMARY KEY,
  event_id    INTEGER NOT NULL REFERENCES events(id),
  member_id   INTEGER NOT NULL REFERENCES members(id),
  position    INTEGER NOT NULL,
  joined_at   TEXT NOT NULL,
  notified_at TEXT,
  UNIQUE (event_id, member_id)
);

-- Tickets, dues and initiation fees. Monthly statements are built from this.
CREATE TABLE payments (
  id              INTEGER PRIMARY KEY,
  member_id       INTEGER NOT NULL REFERENCES members(id),
  kind            TEXT NOT NULL CHECK (kind IN ('ticket','refund','dues','initiation')),
  amount_cents    INTEGER NOT NULL,          -- refunds are negative
  reservation_id  INTEGER REFERENCES reservations(id),
  description     TEXT,
  paid_at         TEXT NOT NULL,
  card_brand      TEXT,
  card_last4      TEXT,
  receipt_number  TEXT UNIQUE
);
CREATE INDEX idx_payments_member_date ON payments(member_id, paid_at);

CREATE TABLE club_letters (
  id            INTEGER PRIMARY KEY,
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  author_id     INTEGER REFERENCES members(id),
  published_at  TEXT
);

-- Member-suggested ideas for future events, with +1 votes (Phase 2).
CREATE TABLE ideas (
  id           INTEGER PRIMARY KEY,
  member_id    INTEGER NOT NULL REFERENCES members(id),
  chapter_id   INTEGER REFERENCES chapters(id),
  category_id  INTEGER REFERENCES categories(id),
  title        TEXT NOT NULL,
  details      TEXT,
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','planned','declined')),
  created_at   TEXT NOT NULL
);
CREATE TABLE idea_votes (
  idea_id    INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  member_id  INTEGER NOT NULL REFERENCES members(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (idea_id, member_id)
);

-- Referrals go to the admin for the same vetting as any applicant.
CREATE TABLE referrals (
  id                 INTEGER PRIMARY KEY,
  referrer_id        INTEGER NOT NULL REFERENCES members(id),
  first_name         TEXT NOT NULL,
  last_name          TEXT NOT NULL,
  email              TEXT NOT NULL,
  note               TEXT,
  status             TEXT NOT NULL DEFAULT 'submitted'
                     CHECK (status IN ('submitted','in_review','approved_guest','invited_to_apply','became_member','declined')),
  created_at         TEXT NOT NULL,
  member_id          INTEGER REFERENCES members(id)   -- set if they joined
);

-- Leave of absence for a quarter; the 3-per-quarter rule does not apply while approved.
CREATE TABLE membership_pauses (
  id           INTEGER PRIMARY KEY,
  member_id    INTEGER NOT NULL REFERENCES members(id),
  quarter      TEXT NOT NULL,                 -- e.g. 2027-Q1
  reason       TEXT,
  status       TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','declined')),
  requested_at TEXT NOT NULL,
  decided_at   TEXT,
  UNIQUE (member_id, quarter)
);

CREATE TABLE reports (
  id           INTEGER PRIMARY KEY,
  reporter_id  INTEGER NOT NULL REFERENCES members(id),
  subject_id   INTEGER REFERENCES members(id),
  event_id     INTEGER REFERENCES events(id),
  details      TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','closed')),
  created_at   TEXT NOT NULL
);

CREATE TABLE blocks (
  blocker_id  INTEGER NOT NULL REFERENCES members(id),
  blocked_id  INTEGER NOT NULL REFERENCES members(id),
  created_at  TEXT NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);

-- Post-event survey (Phase 2). Never used for matching.
CREATE TABLE event_feedback (
  id          INTEGER PRIMARY KEY,
  event_id    INTEGER NOT NULL REFERENCES events(id),
  member_id   INTEGER NOT NULL REFERENCES members(id),
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TEXT NOT NULL,
  UNIQUE (event_id, member_id)
);

-- ---------- Views the screens can read directly ----------

-- Quarter label for any UTC timestamp, e.g. 2026-Q4.
-- Attendance per member per quarter: only check-ins count. Limit is 3 per person.
CREATE VIEW v_quarter_attendance AS
SELECT
  m.id AS member_id,
  m.first_name || ' ' || m.last_name AS member_name,
  strftime('%Y', e.starts_at) || '-Q' || ((CAST(strftime('%m', e.starts_at) AS INTEGER) + 2) / 3) AS quarter,
  COUNT(r.checked_in_at) AS attended,
  3 AS required
FROM members m
JOIN reservations r ON r.member_id = m.id
JOIN events e ON e.id = r.event_id
WHERE m.role = 'member'
GROUP BY m.id, quarter;

-- Spots left per event.
CREATE VIEW v_event_availability AS
SELECT
  e.id AS event_id,
  e.title,
  e.capacity,
  (SELECT COUNT(*) FROM reservations r WHERE r.event_id = e.id AND r.status <> 'cancelled') AS reserved,
  e.capacity - (SELECT COUNT(*) FROM reservations r WHERE r.event_id = e.id AND r.status <> 'cancelled') AS spots_left,
  (SELECT COUNT(*) FROM waitlist_entries w WHERE w.event_id = e.id) AS waitlisted
FROM events e;

-- Monthly statement lines per member (tickets, refunds, dues).
CREATE VIEW v_monthly_statements AS
SELECT
  member_id,
  strftime('%Y-%m', paid_at) AS month,
  SUM(CASE WHEN kind = 'ticket' THEN amount_cents ELSE 0 END) AS tickets_cents,
  SUM(CASE WHEN kind = 'refund' THEN amount_cents ELSE 0 END) AS refunds_cents,
  SUM(CASE WHEN kind IN ('dues','initiation') THEN amount_cents ELSE 0 END) AS dues_cents,
  SUM(amount_cents) AS total_cents,
  COUNT(*) AS line_count
FROM payments
GROUP BY member_id, month;

-- The roster other members see, with privacy applied.
CREATE VIEW v_roster AS
SELECT
  m.id AS member_id,
  m.first_name,
  substr(m.last_name, 1, 1) || '.' AS last_initial,
  CASE WHEN p.show_photo THEN m.avatar_path END AS avatar_path,
  m.occupation,
  m.joined_at
FROM members m
JOIN privacy_settings p ON p.member_id = m.id
WHERE m.role = 'member' AND m.status <> 'ended' AND p.hide_from_roster = 0;
