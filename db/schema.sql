-- Run with the dedicated app role in a private Postgres database.
CREATE TABLE IF NOT EXISTS pharmly_data (key text PRIMARY KEY, body text NOT NULL);
REVOKE ALL ON pharmly_data FROM PUBLIC;
ALTER TABLE pharmly_data ENABLE ROW LEVEL SECURITY;
-- Only the table owner (server process) has access. No direct browser DB clients.
