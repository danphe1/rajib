-- Maintenance page for visitors, with one shared password for a trial view. One row at most.
CREATE TABLE site_access (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled boolean NOT NULL DEFAULT false,
  password_hash text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT enabled OR password_hash <> '')
);
