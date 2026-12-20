CREATE TABLE IF NOT EXISTS rsvp_activity_config (
 event_id TEXT PRIMARY KEY REFERENCES events(id),
 revision INTEGER NOT NULL CHECK(revision>=1)
);
CREATE TABLE IF NOT EXISTS rsvp_activities (
 event_id TEXT NOT NULL REFERENCES events(id), id TEXT NOT NULL,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 80 AND title=trim(title)),
 rule TEXT NOT NULL CHECK(rule IN ('independent','onsite')),
 archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1)),
 created_at TEXT NOT NULL, PRIMARY KEY(event_id,id)
);
CREATE TABLE IF NOT EXISTS rsvp_activity_responses (
 event_id TEXT NOT NULL, activity_id TEXT NOT NULL, guest TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('yes','maybe','no')), updated_at TEXT NOT NULL,
 PRIMARY KEY(event_id,activity_id,guest),
 FOREIGN KEY(event_id,activity_id) REFERENCES rsvp_activities(event_id,id),
 FOREIGN KEY(event_id,guest) REFERENCES replies(event_id,guest) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS rsvp_active ON rsvp_activities(event_id,archived);
CREATE INDEX IF NOT EXISTS rsvp_by_guest ON rsvp_activity_responses(event_id,guest);
