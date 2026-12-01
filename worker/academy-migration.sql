-- Proposed SQLite schema; deploy only after reviewing identity adapter and migrations.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS academy_users (
 id TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('owner','admin','editor','teacher','student','parent')),
 verified INTEGER NOT NULL DEFAULT 0 CHECK(verified IN (0,1)),
 disabled INTEGER NOT NULL DEFAULT 0 CHECK(disabled IN (0,1)),
 trial_started_at INTEGER, permissions_json TEXT NOT NULL DEFAULT '[]', scopes_json TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS academy_grants (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES academy_users(id),
 kind TEXT NOT NULL CHECK(kind IN ('trial','free','paid')),
 status TEXT NOT NULL CHECK(status IN ('active','revoked')),
 starts_at INTEGER NOT NULL, ends_at INTEGER,
 language TEXT NOT NULL CHECK(language IN ('*','ar','en','fr','es','ms','tr')),
 level INTEGER CHECK(level>0), course TEXT,
 CHECK((ends_at IS NOT NULL AND ends_at>starts_at) OR (ends_at IS NULL AND kind='free'))
);
CREATE UNIQUE INDEX IF NOT EXISTS academy_one_trial ON academy_grants(user_id) WHERE kind='trial';
CREATE INDEX IF NOT EXISTS academy_grants_user ON academy_grants(user_id,status);
CREATE TABLE IF NOT EXISTS academy_audit (
 id TEXT PRIMARY KEY, actor_id TEXT NOT NULL, user_id TEXT NOT NULL,
 action TEXT NOT NULL, grant_id TEXT, at INTEGER NOT NULL
);
