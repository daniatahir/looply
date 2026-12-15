// Database layer — SQLite via Node's built-in `node:sqlite` module.
// Zero setup, single file, and no native packages to compile (works on Node 22.13+ / 24+).
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'tandem.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

/** Run fn inside a transaction (all-or-nothing). */
export function transaction(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

export function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      department    TEXT DEFAULT '',
      semester      INTEGER DEFAULT 1,
      bio           TEXT DEFAULT '',
      availability  TEXT DEFAULT '[]',          -- JSON array of days e.g. ["Mon","Wed"]
      mode          TEXT DEFAULT 'Both',         -- Online | On-campus | Both
      hue           INTEGER DEFAULT 40,          -- avatar background colour
      avatar        TEXT DEFAULT '',             -- 3D avatar character id
      created_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skills (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      name     TEXT NOT NULL UNIQUE COLLATE NOCASE,
      category TEXT NOT NULL
    );

    -- A user either OFFERS (can teach) or WANTS (wants to learn) a skill
    CREATE TABLE IF NOT EXISTS user_skills (
      user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      type     TEXT NOT NULL CHECK (type IN ('offer','want')),
      level    TEXT DEFAULT 'Intermediate',      -- Beginner | Intermediate | Expert
      PRIMARY KEY (user_id, skill_id, type)
    );

    -- An exchange: requester teaches one skill, receiver teaches one skill back
    CREATE TABLE IF NOT EXISTS exchanges (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      requester_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requester_skill  INTEGER NOT NULL REFERENCES skills(id),  -- taught by requester
      receiver_skill   INTEGER NOT NULL REFERENCES skills(id),  -- taught by receiver
      message          TEXT DEFAULT '',
      status           TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','accepted','rejected','cancelled','completed')),
      plan             TEXT,                     -- JSON learning plan (AI or template)
      plan_source      TEXT,                     -- 'ai' | 'template'
      sessions_done    INTEGER DEFAULT 0,
      whiteboard       TEXT,                     -- PNG data URL of the shared whiteboard
      created_at       TEXT DEFAULT (datetime('now')),
      updated_at       TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      exchange_id INTEGER NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
      rater_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ratee_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
      review      TEXT DEFAULT '',
      created_at  TEXT DEFAULT (datetime('now')),
      UNIQUE (exchange_id, rater_id)
    );

    -- Messages module: chat + shared resources inside an exchange
    CREATE TABLE IF NOT EXISTS messages (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      exchange_id INTEGER NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
      sender_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind        TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text','link','file')),
      body        TEXT DEFAULT '',
      title       TEXT DEFAULT '',
      url         TEXT DEFAULT '',
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Learning Studio: assignments, session notes, session log
    CREATE TABLE IF NOT EXISTS assignments (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      exchange_id INTEGER NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
      creator_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assignee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title       TEXT NOT NULL,
      details     TEXT DEFAULT '',
      due         TEXT DEFAULT '',
      done        INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS notes (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      exchange_id INTEGER NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
      author_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title       TEXT DEFAULT '',
      body        TEXT NOT NULL,
      created_at  TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      exchange_id INTEGER NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
      minutes     INTEGER DEFAULT 60,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    -- Skill Passport: endorsements of a skill by a swap partner
    CREATE TABLE IF NOT EXISTS endorsements (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      endorser_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_id    INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      created_at  TEXT DEFAULT (datetime('now')),
      UNIQUE (endorser_id, user_id, skill_id)
    );
  `);
}

export function resetSchema() {
  db.exec(`
    DROP TABLE IF EXISTS endorsements;
    DROP TABLE IF EXISTS sessions;
    DROP TABLE IF EXISTS notes;
    DROP TABLE IF EXISTS assignments;
    DROP TABLE IF EXISTS messages;
    DROP TABLE IF EXISTS ratings;
    DROP TABLE IF EXISTS exchanges;
    DROP TABLE IF EXISTS user_skills;
    DROP TABLE IF EXISTS skills;
    DROP TABLE IF EXISTS users;
  `);
  createSchema();
}

// ---------- shared query helpers ----------

export function getSkillsForUser(userId) {
  return db.prepare(`
    SELECT s.id, s.name, s.category, us.type, us.level
    FROM user_skills us JOIN skills s ON s.id = us.skill_id
    WHERE us.user_id = ? ORDER BY s.name`).all(userId);
}

export function getRatingSummary(userId) {
  const r = db.prepare(`SELECT ROUND(AVG(stars),1) AS avg, COUNT(*) AS count FROM ratings WHERE ratee_id = ?`).get(userId);
  return { avg: r.avg || 0, count: r.count };
}

export function getCompletedCount(userId) {
  return db.prepare(`SELECT COUNT(*) c FROM exchanges WHERE status='completed' AND (requester_id=? OR receiver_id=?)`).get(userId, userId).c;
}

/** Public user shape used across the API (never exposes password/email of others). */
export function publicUser(u, { withEmail = false } = {}) {
  if (!u) return null;
  const skills = getSkillsForUser(u.id);
  return {
    id: u.id,
    name: u.name,
    ...(withEmail ? { email: u.email } : {}),
    department: u.department,
    semester: u.semester,
    bio: u.bio,
    availability: JSON.parse(u.availability || '[]'),
    mode: u.mode,
    hue: u.hue,
    avatar: u.avatar || '',
    createdAt: u.created_at,
    offers: skills.filter(s => s.type === 'offer').map(({ type, ...s }) => s),
    wants: skills.filter(s => s.type === 'want').map(({ type, ...s }) => s),
    rating: getRatingSummary(u.id),
    swaps: getCompletedCount(u.id),
  };
}

export function findOrCreateSkill(name, category = 'Other') {
  const clean = String(name).trim();
  if (!clean) return null;
  const existing = db.prepare('SELECT * FROM skills WHERE name = ?').get(clean);
  if (existing) return existing;
  const info = db.prepare('INSERT INTO skills (name, category) VALUES (?, ?)').run(clean, category);
  return { id: info.lastInsertRowid, name: clean, category };
}
