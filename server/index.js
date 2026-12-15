import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, publicUser, findOrCreateSkill, transaction } from './db.js';
import { seed } from './seed.js';
import { findMatches, findChains, scorePair } from './matching.js';
import { aiEnabled, suggestSkills, draftRequest, learningPlan } from './ai.js';
import { registerModules, UPLOAD_DIR } from './modules.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';

if (seed()) console.log('✔ Fresh database seeded (demo password: demo1234)');

const app = express();
app.use(cors());
app.use(express.json({ limit: '4mb' }));
app.use('/uploads', express.static(UPLOAD_DIR));

// ── helpers ─────────────────────────────────────────────────
const sign = (user) => jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
const getUser = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(Number(id) || 0);
const allPublicUsers = () => db.prepare('SELECT * FROM users').all().map(u => publicUser(u));
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const { id } = jwt.verify(token, JWT_SECRET);
    req.user = getUser(id);
    if (!req.user) throw new Error();
    next();
  } catch {
    res.status(401).json({ error: 'Please log in again.' });
  }
}

function setUserSkills(userId, list, type) {
  if (!Array.isArray(list)) return;
  db.prepare('DELETE FROM user_skills WHERE user_id=? AND type=?').run(userId, type);
  const ins = db.prepare('INSERT OR REPLACE INTO user_skills (user_id, skill_id, type, level) VALUES (?,?,?,?)');
  for (const s of list.slice(0, 12)) {
    const skill = s.id ? db.prepare('SELECT * FROM skills WHERE id=?').get(s.id) : findOrCreateSkill(s.name, s.category || 'Other');
    if (skill) ins.run(userId, skill.id, type, ['Beginner', 'Intermediate', 'Expert'].includes(s.level) ? s.level : 'Intermediate');
  }
}

// ── auth ────────────────────────────────────────────────────
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, department = '', semester = 1 } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email.' });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email.toLowerCase())) return res.status(409).json({ error: 'An account with this email already exists.' });
  const info = db.prepare(`INSERT INTO users (name,email,password_hash,department,semester,hue,availability) VALUES (?,?,?,?,?,?,?)`)
    .run(name.trim(), email.toLowerCase().trim(), bcrypt.hashSync(password, 10), department, Number(semester) || 1, Math.floor(Math.random() * 360), '[]');
  const user = getUser(info.lastInsertRowid);
  res.json({ token: sign(user), user: publicUser(user, { withEmail: true }) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase().trim());
  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) return res.status(401).json({ error: 'Incorrect email or password.' });
  res.json({ token: sign(user), user: publicUser(user, { withEmail: true }) });
});

app.get('/api/me', auth, (req, res) => res.json(publicUser(req.user, { withEmail: true })));

// ── profile ─────────────────────────────────────────────────
app.put('/api/me', auth, (req, res) => {
  const b = req.body || {};
  const u = req.user;
  db.prepare(`UPDATE users SET name=?, department=?, semester=?, bio=?, availability=?, mode=?, hue=?, avatar=? WHERE id=?`).run(
    (b.name ?? u.name).trim() || u.name, b.department ?? u.department, Number(b.semester ?? u.semester) || 1,
    (b.bio ?? u.bio).slice(0, 600), JSON.stringify(b.availability ?? JSON.parse(u.availability)),
    ['Online', 'On-campus', 'Both'].includes(b.mode) ? b.mode : u.mode, Number.isFinite(b.hue) ? b.hue : u.hue, typeof b.avatar === 'string' ? b.avatar.replace(/[^A-Za-z_]/g, '').slice(0, 40) : u.avatar, u.id);
  transaction(() => { setUserSkills(u.id, b.offers, 'offer'); setUserSkills(u.id, b.wants, 'want'); });
  res.json(publicUser(getUser(u.id), { withEmail: true }));
});

app.get('/api/users/:id', auth, (req, res) => {
  const u = getUser(req.params.id);
  if (!u) return res.status(404).json({ error: 'Student not found.' });
  const pu = publicUser(u);
  const reviews = db.prepare(`SELECT r.stars, r.review, r.created_at, u.name, u.hue, u.avatar, u.id AS raterId
                              FROM ratings r JOIN users u ON u.id = r.rater_id WHERE r.ratee_id = ? ORDER BY r.created_at DESC`).all(u.id);
  const match = u.id !== req.user.id ? scorePair(publicUser(req.user), pu) : null;
  res.json({ ...pu, reviews, match });
});

// ── skills & marketplace ────────────────────────────────────
app.get('/api/skills', (req, res) => {
  const rows = db.prepare(`
    SELECT s.id, s.name, s.category,
      SUM(CASE WHEN us.type='offer' THEN 1 ELSE 0 END) AS offeredBy,
      SUM(CASE WHEN us.type='want'  THEN 1 ELSE 0 END) AS wantedBy
    FROM skills s LEFT JOIN user_skills us ON us.skill_id = s.id
    GROUP BY s.id ORDER BY offeredBy DESC, s.name`).all();
  const teachers = db.prepare(`SELECT us.skill_id, u.id, u.name, u.hue, u.avatar FROM user_skills us JOIN users u ON u.id=us.user_id WHERE us.type='offer'`).all();
  const bySkill = {};
  for (const t of teachers) (bySkill[t.skill_id] ||= []).push({ id: t.id, name: t.name, hue: t.hue, avatar: t.avatar });
  res.json(rows.map(r => ({ ...r, teachers: bySkill[r.id] || [] })));
});

app.get('/api/categories', (req, res) => {
  res.json(db.prepare(`SELECT category AS name, COUNT(*) AS skills FROM skills GROUP BY category ORDER BY skills DESC`).all());
});

// Search & filter students: ?q=&category=&level=&department=&mode=&type=offer|want
app.get('/api/students', auth, (req, res) => {
  const { q = '', category = '', level = '', department = '', mode = '', type = 'offer', sort = 'match' } = req.query;
  const me = publicUser(req.user);
  const needle = q.toLowerCase().trim();
  let list = allPublicUsers().filter(u => u.id !== me.id);
  list = list.filter(u => {
    const pool = type === 'want' ? u.wants : u.offers;
    const skillOk = pool.filter(s =>
      (!category || s.category === category) &&
      (!level || s.level === level) &&
      (!needle || s.name.toLowerCase().includes(needle)));
    const textOk = !needle || u.name.toLowerCase().includes(needle) || u.department.toLowerCase().includes(needle);
    const hasSkillFilter = category || level;
    return (hasSkillFilter ? skillOk.length > 0 : true) && (needle ? (skillOk.length > 0 || textOk) : true)
      && (!department || u.department === department)
      && (!mode || u.mode === mode || u.mode === 'Both');
  });
  const withScore = list.map(u => ({ ...u, match: scorePair(me, u) }));
  if (sort === 'rating') withScore.sort((a, b) => b.rating.avg - a.rating.avg || b.swaps - a.swaps);
  else if (sort === 'new') withScore.sort((a, b) => b.id - a.id);
  else withScore.sort((a, b) => (b.match?.score || 0) - (a.match?.score || 0));
  res.json(withScore);
});

// Latest real reviews from the platform (used on the landing page)
app.get('/api/reviews/recent', (req, res) => {
  res.json(db.prepare(`SELECT r.stars, r.review, u.name, u.hue, u.avatar, u.department, s.name AS skill
    FROM ratings r JOIN users u ON u.id = r.rater_id JOIN exchanges e ON e.id = r.exchange_id
    JOIN skills s ON s.id = CASE WHEN e.requester_id = r.rater_id THEN e.receiver_skill ELSE e.requester_skill END
    WHERE r.review != '' ORDER BY r.stars DESC, r.created_at DESC LIMIT 6`).all());
});

// Public preview of a few teachers for the landing page
app.get('/api/featured', (req, res) => {
  res.json(db.prepare(`SELECT id, name, hue, avatar FROM users WHERE avatar != '' ORDER BY id LIMIT 8`).all());
});

app.get('/api/departments', (req, res) => {
  res.json(db.prepare(`SELECT DISTINCT department FROM users WHERE department != '' ORDER BY department`).all().map(r => r.department));
});

app.get('/api/stats', (req, res) => {
  res.json({
    students: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    skills: db.prepare('SELECT COUNT(DISTINCT skill_id) c FROM user_skills WHERE type=\'offer\'').get().c,
    swaps: db.prepare(`SELECT COUNT(*) c FROM exchanges WHERE status IN ('accepted','completed')`).get().c,
    hours: db.prepare(`SELECT COALESCE(SUM(sessions_done),0) c FROM exchanges`).get().c * 2,
  });
});

// ── matching ────────────────────────────────────────────────
app.get('/api/matches', auth, (req, res) => {
  const me = publicUser(req.user);
  const everyone = allPublicUsers();
  res.json({
    profileComplete: me.offers.length > 0 && me.wants.length > 0,
    matches: findMatches(me, everyone),
    chains: findChains(me, everyone),
  });
});

// ── exchanges ───────────────────────────────────────────────
function exchangeView(e, meId) {
  const skill = (id) => db.prepare('SELECT id, name, category FROM skills WHERE id=?').get(id);
  const iAmRequester = e.requester_id === meId;
  const partner = publicUser(getUser(iAmRequester ? e.receiver_id : e.requester_id));
  const myRating = db.prepare('SELECT stars, review FROM ratings WHERE exchange_id=? AND rater_id=?').get(e.id, meId) || null;
  const theirRating = db.prepare('SELECT stars, review FROM ratings WHERE exchange_id=? AND rater_id!=?').get(e.id, meId) || null;
  return {
    id: e.id,
    status: e.status,
    direction: iAmRequester ? 'outgoing' : 'incoming',
    partner,
    iTeach: skill(iAmRequester ? e.requester_skill : e.receiver_skill),
    iLearn: skill(iAmRequester ? e.receiver_skill : e.requester_skill),
    message: e.message,
    plan: e.plan ? JSON.parse(e.plan) : null,
    planSource: e.plan_source,
    sessionsDone: e.sessions_done,
    myRating, theirRating,
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  };
}

app.get('/api/exchanges', auth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM exchanges WHERE requester_id=? OR receiver_id=? ORDER BY updated_at DESC`).all(req.user.id, req.user.id);
  res.json(rows.map(e => exchangeView(e, req.user.id)));
});

app.post('/api/exchanges', auth, (req, res) => {
  const { message = '' } = req.body || {};
  const receiverId = Number(req.body?.receiverId) || 0, teachSkillId = Number(req.body?.teachSkillId) || 0, learnSkillId = Number(req.body?.learnSkillId) || 0;
  const me = req.user.id;
  if (Number(receiverId) === me) return res.status(400).json({ error: 'You cannot swap with yourself.' });
  const receiver = getUser(receiverId);
  if (!receiver) return res.status(404).json({ error: 'Student not found.' });
  const has = (uid, sid, type) => db.prepare('SELECT 1 FROM user_skills WHERE user_id=? AND skill_id=? AND type=?').get(uid, sid, type);
  if (!has(me, teachSkillId, 'offer')) return res.status(400).json({ error: 'Pick a skill from your offered skills to teach.' });
  if (!has(receiver.id, learnSkillId, 'offer')) return res.status(400).json({ error: `${receiver.name} doesn't offer that skill.` });
  const dup = db.prepare(`SELECT 1 FROM exchanges WHERE status IN ('pending','accepted')
     AND ((requester_id=? AND receiver_id=?) OR (requester_id=? AND receiver_id=?))`).get(me, receiver.id, receiver.id, me);
  if (dup) return res.status(409).json({ error: `You already have an active swap with ${receiver.name.split(' ')[0]}.` });
  const info = db.prepare(`INSERT INTO exchanges (requester_id, receiver_id, requester_skill, receiver_skill, message) VALUES (?,?,?,?,?)`)
    .run(me, receiver.id, teachSkillId, learnSkillId, String(message).slice(0, 500));
  res.json(exchangeView(db.prepare('SELECT * FROM exchanges WHERE id=?').get(info.lastInsertRowid), me));
});

function loadOwned(req, res) {
  const e = db.prepare('SELECT * FROM exchanges WHERE id=?').get(Number(req.params.id) || 0);
  if (!e || (e.requester_id !== req.user.id && e.receiver_id !== req.user.id)) { res.status(404).json({ error: 'Exchange not found.' }); return null; }
  return e;
}
const setStatus = (id, status) => db.prepare(`UPDATE exchanges SET status=?, updated_at=datetime('now') WHERE id=?`).run(status, id);

async function buildPlan(e) {
  const a = getUser(e.requester_id), b = getUser(e.receiver_id);
  const sk = (id) => db.prepare('SELECT name FROM skills WHERE id=?').get(id).name;
  const days = JSON.parse(a.availability).filter(d => JSON.parse(b.availability).includes(d));
  const plan = await learningPlan({ aName: a.name.split(' ')[0], aSkill: sk(e.requester_skill), bName: b.name.split(' ')[0], bSkill: sk(e.receiver_skill), days });
  db.prepare('UPDATE exchanges SET plan=?, plan_source=? WHERE id=?').run(JSON.stringify(plan), plan.source, e.id);
}

app.post('/api/exchanges/:id/:action', auth, wrap(async (req, res, next) => {
  if (!['accept', 'reject', 'cancel', 'session', 'complete', 'rate', 'plan'].includes(req.params.action)) return next();
  const e = loadOwned(req, res); if (!e) return;
  const isReceiver = e.receiver_id === req.user.id;
  const { action } = req.params;
  const bad = (msg) => res.status(400).json({ error: msg });

  if (action === 'accept' || action === 'reject') {
    if (!isReceiver) return bad('Only the receiver can respond to this request.');
    if (e.status !== 'pending') return bad('This request is no longer pending.');
    setStatus(e.id, action === 'accept' ? 'accepted' : 'rejected');
    if (action === 'accept') await buildPlan(e);
  } else if (action === 'cancel') {
    if (e.status !== 'pending') return bad('Only pending requests can be cancelled.');
    setStatus(e.id, 'cancelled');
  } else if (action === 'session') {
    if (e.status !== 'accepted') return bad('Exchange is not active.');
    if (e.sessions_done >= 8) return bad('All 8 sessions are already logged.');
    db.prepare(`UPDATE exchanges SET sessions_done = sessions_done + 1, updated_at=datetime('now') WHERE id=?`).run(e.id);
    db.prepare('INSERT INTO sessions (exchange_id, minutes) VALUES (?, ?)').run(e.id, Number(req.body?.minutes) || 60);
  } else if (action === 'complete') {
    if (e.status !== 'accepted') return bad('Only active exchanges can be completed.');
    setStatus(e.id, 'completed');
  } else if (action === 'rate') {
    if (e.status !== 'completed') return bad('You can rate once the exchange is completed.');
    const stars = Math.max(1, Math.min(5, Number(req.body?.stars) || 5));
    const ratee = isReceiver ? e.requester_id : e.receiver_id;
    db.prepare(`INSERT OR REPLACE INTO ratings (exchange_id, rater_id, ratee_id, stars, review) VALUES (?,?,?,?,?)`)
      .run(e.id, req.user.id, ratee, stars, String(req.body?.review || '').slice(0, 300));
  } else if (action === 'plan') {
    if (!['accepted', 'completed'].includes(e.status)) return bad('Plans are created for accepted exchanges.');
    await buildPlan(e);
  } else return res.status(404).json({ error: 'Unknown action.' });

  res.json(exchangeView(db.prepare('SELECT * FROM exchanges WHERE id=?').get(e.id), req.user.id));
}));

app.get('/api/exchanges/:id', auth, (req, res) => {
  const e = loadOwned(req, res); if (!e) return;
  res.json(exchangeView(e, req.user.id));
});

registerModules(app, { auth, wrap, exchangeView, buildPlan });

// ── AI ──────────────────────────────────────────────────────
app.get('/api/ai/status', (req, res) => res.json({ enabled: aiEnabled() }));

app.post('/api/ai/suggest-skills', auth, wrap(async (req, res) => {
  const bio = String(req.body?.bio || '').slice(0, 800);
  if (bio.trim().length < 10) return res.status(400).json({ error: 'Write a sentence or two about yourself first.' });
  const names = db.prepare('SELECT name FROM skills').all().map(r => r.name);
  const out = await suggestSkills(bio, names);
  const lookup = (n) => db.prepare('SELECT id, name, category FROM skills WHERE name=?').get(n);
  res.json({ offers: out.offers.map(lookup).filter(Boolean), wants: out.wants.map(lookup).filter(Boolean), source: out.source });
}));

app.post('/api/ai/draft-request', auth, wrap(async (req, res) => {
  const { receiverId, teachSkillId, learnSkillId } = req.body || {};
  const other = getUser(receiverId);
  if (!other) return res.status(404).json({ error: 'Student not found.' });
  const sk = (id) => db.prepare('SELECT name FROM skills WHERE id=?').get(Number(id) || 0)?.name || 'a skill';
  res.json(await draftRequest(publicUser(req.user), publicUser(other), sk(teachSkillId), sk(learnSkillId)));
}));

// ── production: serve built client ─────────────────────────
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

app.listen(PORT, () => console.log(`→ Looply API on http://localhost:${PORT}  (AI: ${aiEnabled() ? 'on' : 'rule-based fallback'})`));
