CREATE TABLE IF NOT EXISTS academy_credentials (
  user_id TEXT PRIMARY KEY REFERENCES academy_users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS academy_invitations (
  user_id TEXT PRIMARY KEY REFERENCES academy_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS academy_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES academy_users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS academy_sessions_expiry ON academy_sessions(expires_at);

CREATE TABLE IF NOT EXISTS academy_login_limits (
  client_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
