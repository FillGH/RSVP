CREATE TABLE IF NOT EXISTS rsvp_custom_questions (
 event_id TEXT NOT NULL, activity_id TEXT NOT NULL,
 locked INTEGER NOT NULL DEFAULT 0 CHECK(locked IN (0,1)),
 PRIMARY KEY(event_id,activity_id),
 FOREIGN KEY(event_id,activity_id) REFERENCES rsvp_activities(event_id,id)
);
CREATE TABLE IF NOT EXISTS rsvp_activity_options (
 event_id TEXT NOT NULL, activity_id TEXT NOT NULL, id TEXT NOT NULL,
 position INTEGER NOT NULL CHECK(position BETWEEN 0 AND 11),
 label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 160 AND label=trim(label)),
 PRIMARY KEY(event_id,activity_id,id), UNIQUE(event_id,activity_id,position),
 FOREIGN KEY(event_id,activity_id) REFERENCES rsvp_custom_questions(event_id,activity_id)
);
CREATE TABLE IF NOT EXISTS rsvp_choice_answers (
 event_id TEXT NOT NULL, activity_id TEXT NOT NULL, guest TEXT NOT NULL,
 option_id TEXT NOT NULL, updated_at TEXT NOT NULL,
 PRIMARY KEY(event_id,activity_id,guest),
 FOREIGN KEY(event_id,activity_id,option_id) REFERENCES rsvp_activity_options(event_id,activity_id,id),
 FOREIGN KEY(event_id,guest) REFERENCES replies(event_id,guest) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS rsvp_choice_guest ON rsvp_choice_answers(event_id,guest);
