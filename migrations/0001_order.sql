CREATE TABLE IF NOT EXISTS rsvp_reply_meta (
 event_id TEXT NOT NULL, guest TEXT NOT NULL, first_response_at TEXT,
 revision INTEGER NOT NULL CHECK(revision>=1),
 PRIMARY KEY(event_id,guest),
 FOREIGN KEY(event_id,guest) REFERENCES replies(event_id,guest) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS rsvp_write_guard (
 token TEXT PRIMARY KEY, ok INTEGER NOT NULL CHECK(ok=1)
);
