-- Adds seminar flag so certificate templates and distribution are only active for seminars.
-- Defaulting existing rows to 1 preserves behavior for previously created events.
ALTER TABLE events
    ADD COLUMN is_seminar TINYINT(1) NOT NULL DEFAULT 1 AFTER event_name;
