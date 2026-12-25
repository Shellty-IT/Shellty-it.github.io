CREATE TABLE visits (
  id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  data TEXT NOT NULL
);

CREATE INDEX visits_started_at ON visits (started_at);
