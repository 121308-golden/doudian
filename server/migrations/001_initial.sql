CREATE TABLE IF NOT EXISTS users (
 id text PRIMARY KEY, username text NOT NULL UNIQUE,
 password_hash text, name text NOT NULL, bio text NOT NULL DEFAULT '',
 color text NOT NULL DEFAULT '#D7E2C6', initial text NOT NULL,
 role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
 status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
 preferences jsonb NOT NULL DEFAULT '{}', private_data jsonb NOT NULL DEFAULT '{}',
 created bigint NOT NULL, updated bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires bigint NOT NULL, created bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS assets (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id), storage_name text NOT NULL UNIQUE,
 name text NOT NULL, mime text NOT NULL, size integer NOT NULL CHECK(size > 0), created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS contents (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id),
 kind text NOT NULL CHECK(kind IN ('post','pattern')),
 status text NOT NULL CHECK(status IN ('draft','pending','published','changes','rejected','offline','restricted','deleted')),
 title text NOT NULL, category text NOT NULL, version integer NOT NULL DEFAULT 1,
 data jsonb NOT NULL, pending_data jsonb,
 created bigint NOT NULL, updated bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS contents_feed ON contents(kind,status,created DESC);
CREATE TABLE IF NOT EXISTS content_versions (
 content_id text NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
 version integer NOT NULL, snapshot jsonb NOT NULL, created bigint NOT NULL,
 PRIMARY KEY(content_id,version)
);
CREATE TABLE IF NOT EXISTS library (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id),
 pattern_id text NOT NULL REFERENCES contents(id), snapshot jsonb NOT NULL,
 created bigint NOT NULL, UNIQUE(owner,pattern_id)
);
CREATE TABLE IF NOT EXISTS drafts (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id),
 data jsonb NOT NULL, revision integer NOT NULL DEFAULT 1,
 created bigint NOT NULL, updated bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id),
 data jsonb NOT NULL, revision integer NOT NULL DEFAULT 1,
 created bigint NOT NULL, updated bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS relations (
 owner text NOT NULL REFERENCES users(id), kind text NOT NULL CHECK(kind IN ('follow','favorite','like','mute','block','hide')),
 target text NOT NULL, created bigint NOT NULL, PRIMARY KEY(owner,kind,target)
);
CREATE TABLE IF NOT EXISTS comments (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id),
 target text NOT NULL REFERENCES contents(id), parent_id text REFERENCES comments(id),
 text text NOT NULL, created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS conversations (
 id text PRIMARY KEY, a text NOT NULL REFERENCES users(id), b text NOT NULL REFERENCES users(id),
 requester text NOT NULL REFERENCES users(id), accepted boolean NOT NULL DEFAULT false,
 created bigint NOT NULL, UNIQUE(a,b), CHECK(a < b)
);
CREATE TABLE IF NOT EXISTS messages (
 id text PRIMARY KEY, conversation_id text NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
 sender text NOT NULL REFERENCES users(id), text text NOT NULL, card jsonb, created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id), text text NOT NULL,
 route text NOT NULL, interaction boolean NOT NULL DEFAULT false,
 is_read boolean NOT NULL DEFAULT false, created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id), target text NOT NULL,
 data jsonb NOT NULL, status text NOT NULL DEFAULT 'open', created bigint NOT NULL, updated bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS tickets (
 id text PRIMARY KEY, owner text NOT NULL REFERENCES users(id), data jsonb NOT NULL,
 status text NOT NULL DEFAULT 'open', created bigint NOT NULL, updated bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS audit (
 id text PRIMARY KEY, actor text REFERENCES users(id), type text NOT NULL,
 target text NOT NULL, detail text NOT NULL, created bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS categories (name text PRIMARY KEY);
INSERT INTO categories(name) VALUES ('可爱动物'),('花草植物'),('美食日常'),('像素风景'),('节日礼物'),('小物挂件') ON CONFLICT DO NOTHING;
