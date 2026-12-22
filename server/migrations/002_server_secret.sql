-- Signing secret for hosts where APP_SECRET is not set. One row only. Backups leave it out.
CREATE TABLE server_secret (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  value text NOT NULL
);
