-- Careerly D1 (SQLite) Schema
-- Preserves 24-char MongoDB ObjectId strings as TEXT primary keys for zero-data-loss migration.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone TEXT,
  current_location TEXT,
  education_json TEXT NOT NULL DEFAULT '[]',
  skills_json TEXT NOT NULL DEFAULT '[]',
  preferences_json TEXT NOT NULL DEFAULT '{}',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_active INTEGER NOT NULL DEFAULT 1,
  refresh_tokens_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  description TEXT,
  opportunity_type TEXT NOT NULL DEFAULT 'JOB',
  work_mode TEXT NOT NULL DEFAULT 'NOT_SPECIFIED',
  employment_type TEXT NOT NULL DEFAULT 'NOT_SPECIFIED',
  location TEXT,
  source_name TEXT,
  source_url TEXT,
  application_url TEXT,
  advertisement_date TEXT,
  deadline TEXT,
  deadline_is_date_only INTEGER NOT NULL DEFAULT 0,
  expected_start_date TEXT,
  salary_json TEXT,
  eligibility TEXT,
  required_skills_json TEXT NOT NULL DEFAULT '[]',
  tags_json TEXT NOT NULL DEFAULT '[]',
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'SAVED',
  next_action TEXT,
  next_action_at TEXT,
  is_bookmarked INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  dedupe_key TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_opp_owner_status_deadline ON opportunities(owner_id, status, deadline);
CREATE UNIQUE INDEX IF NOT EXISTS idx_opp_owner_dedupe ON opportunities(owner_id, dedupe_key) WHERE dedupe_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  applied_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'APPLIED',
  application_method TEXT,
  application_reference TEXT,
  resume_version TEXT,
  cover_letter_used INTEGER NOT NULL DEFAULT 0,
  contact_person_json TEXT,
  current_stage TEXT,
  follow_up_at TEXT,
  last_updated_at TEXT NOT NULL,
  outcome_notes TEXT,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  reapplied_from TEXT,
  status_history_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_app_owner_status ON applications(owner_id, status, applied_at);
CREATE INDEX IF NOT EXISTS idx_app_owner_opp_active ON applications(owner_id, opportunity_id, is_active);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'CUSTOM',
  remind_at TEXT NOT NULL,
  remind_at_is_date_only INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING',
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  opportunity_id TEXT REFERENCES opportunities(id) ON DELETE SET NULL,
  application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  notification_status TEXT NOT NULL DEFAULT 'NOT_CONFIGURED',
  completed_at TEXT,
  dismissed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rem_owner_status_remind ON reminders(owner_id, status, remind_at);

CREATE TABLE IF NOT EXISTS company_watches (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  careers_page_url TEXT,
  expected_ad_date TEXT,
  expected_ad_range_start TEXT,
  expected_ad_range_end TEXT,
  role_or_department TEXT,
  source TEXT,
  notes TEXT,
  reminder_date TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  checked_at TEXT,
  converted_opportunity_id TEXT REFERENCES opportunities(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_watch_owner_status ON company_watches(owner_id, status, reminder_date);

CREATE TABLE IF NOT EXISTS interviews (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  round_name TEXT NOT NULL,
  interview_type TEXT NOT NULL DEFAULT 'VIDEO',
  scheduled_at TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  meeting_url TEXT,
  location TEXT,
  contact_person_json TEXT,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  preparation_notes TEXT,
  feedback_notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_iv_owner_status_sched ON interviews(owner_id, status, scheduled_at);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  related_entity_type TEXT NOT NULL DEFAULT 'GENERAL',
  opportunity_id TEXT REFERENCES opportunities(id) ON DELETE SET NULL,
  application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_note_owner_type ON notes(owner_id, related_entity_type, created_at);

CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_name TEXT NOT NULL,
  conducting_body TEXT,
  exam_date TEXT,
  exam_date_is_date_only INTEGER NOT NULL DEFAULT 0,
  application_deadline TEXT,
  applied_at TEXT,
  status TEXT NOT NULL DEFAULT 'APPLIED',
  registration_number TEXT,
  exam_center TEXT,
  official_url TEXT,
  admit_card_url TEXT,
  syllabus_topics_json TEXT NOT NULL DEFAULT '[]',
  preparation_notes TEXT,
  opportunity_id TEXT REFERENCES opportunities(id) ON DELETE SET NULL,
  application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_exam_owner_status_date ON exams(owner_id, status, exam_date);

CREATE TABLE IF NOT EXISTS vault_items (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'PROFILE',
  url TEXT,
  text_value TEXT,
  tag TEXT,
  notes TEXT,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_vault_owner_cat ON vault_items(owner_id, category, is_pinned, updated_at);

