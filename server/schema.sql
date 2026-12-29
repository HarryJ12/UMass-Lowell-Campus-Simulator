CREATE TABLE IF NOT EXISTS balls (
	pitch integer PRIMARY KEY NOT NULL,
	kick text NOT NULL,
	stamp integer NOT NULL
);

CREATE TABLE IF NOT EXISTS riders (
	id text PRIMARY KEY NOT NULL,
	seen integer NOT NULL,
	pose text NOT NULL
);

CREATE INDEX IF NOT EXISTS active ON riders (seen);
CREATE TABLE IF NOT EXISTS visitors (
	id text PRIMARY KEY NOT NULL,
	last text NOT NULL,
	seen integer NOT NULL
);

CREATE TABLE IF NOT EXISTS visits (
	site text PRIMARY KEY NOT NULL,
	visits integer NOT NULL,
	browsers integer NOT NULL
);

-- Retain message bodies only until accepted for delivery.
CREATE TABLE IF NOT EXISTS bug_reports (
  id INTEGER PRIMARY KEY,
  created INTEGER NOT NULL,
  source TEXT NOT NULL,
  message TEXT
);
CREATE INDEX IF NOT EXISTS report_time ON bug_reports (created);
