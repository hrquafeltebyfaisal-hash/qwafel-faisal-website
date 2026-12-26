ALTER TABLE applications ADD COLUMN attendance TEXT;
ALTER TABLE applications ADD COLUMN attendance_at TEXT;
ALTER TABLE applications ADD COLUMN penalty_applied INTEGER NOT NULL DEFAULT 0;
ALTER TABLE volunteers ADD COLUMN absence_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE volunteers ADD COLUMN ban_events_remaining INTEGER NOT NULL DEFAULT 0;
ALTER TABLE volunteers ADD COLUMN ban_after_date TEXT;
ALTER TABLE volunteers ADD COLUMN ban_after_event_id INTEGER;
ALTER TABLE volunteers ADD COLUMN suspended_reason TEXT;
