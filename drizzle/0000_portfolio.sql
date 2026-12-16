CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
  email TEXT NOT NULL CHECK(length(email) BETWEEN 3 AND 254),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 3000),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX messages_created ON messages(created_at);
--> statement-breakpoint
CREATE TABLE project_cache (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  payload TEXT NOT NULL,
  refreshed_at INTEGER NOT NULL,
  retry_after INTEGER NOT NULL
);