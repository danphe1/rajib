CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin','editor')),
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- One row per editable item. `draft` is what editors change; `published` is what visitors see.
CREATE TABLE entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection text NOT NULL,
  slug text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  position integer NOT NULL DEFAULT 0,
  draft jsonb NOT NULL,
  published jsonb,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE (collection, slug),
  CHECK ((status = 'published') = (published IS NOT NULL))
);
CREATE INDEX entries_listing ON entries(collection, status, position);

CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  filename text NOT NULL,
  mime text NOT NULL,
  bytes integer NOT NULL,
  width integer NOT NULL,
  height integer NOT NULL,
  kind text NOT NULL DEFAULT 'photo' CHECK (kind IN ('photo','illustration')),
  alt jsonb NOT NULL DEFAULT '{"ne":"","en":""}',
  caption jsonb NOT NULL DEFAULT '{"ne":"","en":""}',
  credit text NOT NULL DEFAULT '',
  license text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  -- An illustrated version is its own media row that points back to its original.
  illustration_of uuid REFERENCES media(id) ON DELETE CASCADE,
  illustration_status text NOT NULL DEFAULT 'none' CHECK (illustration_status IN ('none','processing','review','approved','failed')),
  illustration_error text NOT NULL DEFAULT '',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_illustration ON media(illustration_of);

CREATE TABLE media_blobs (
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  variant text NOT NULL,
  mime text NOT NULL,
  data bytea NOT NULL,
  PRIMARY KEY (media_id, variant)
);

CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL DEFAULT '',
  municipality text NOT NULL,
  ward text NOT NULL DEFAULT '',
  topic text NOT NULL,
  body text NOT NULL,
  language text NOT NULL,
  consent_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','resolved','spam')),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_listing ON messages(status, created_at DESC);

CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  user_email text NOT NULL,
  action text NOT NULL,
  target text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT ''
);

-- Keys are keyed hashes, so no visitor address is stored.
CREATE TABLE rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  count integer NOT NULL
);
