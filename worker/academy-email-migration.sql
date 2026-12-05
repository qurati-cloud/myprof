CREATE TABLE IF NOT EXISTS academy_email_links (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('register','reset')),
  expires_at INTEGER NOT NULL,
  UNIQUE(email, purpose)
);
