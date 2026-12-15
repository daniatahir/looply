// ─────────────────────────────────────────────────────────────
//  Looply extra modules
//   • Messages        – chat + resource sharing per exchange
//   • Learning Studio – whiteboard, assignments, session notes
//   • Skill Passport  – certificates, endorsements, achievements
//   • Analytics       – learning progress + "Skill Wrapped"
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db, publicUser } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const skillName = (id) => db.prepare('SELECT name FROM skills WHERE id=?').get(id)?.name;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function registerModules(app, { auth, wrap, exchangeView, buildPlan }) {
  // Load an exchange the current user belongs to
  const owned = (req, res) => {
    const e = db.prepare('SELECT * FROM exchanges WHERE id=?').get(Number(req.params.id) || 0);
    if (!e || (e.requester_id !== req.user.id && e.receiver_id !== req.user.id)) { res.status(404).json({ error: 'Exchange not found.' }); return null; }
    return e;
  };
  const partnerOf = (e, me) => (e.requester_id === me ? e.receiver_id : e.requester_id);

  // ── MESSAGES ───────────────────────────────────────────────
  app.get('/api/conversations', auth, (req, res) => {
    const me = req.user.id;
    const rows = db.prepare(`SELECT * FROM exchanges WHERE (requester_id=? OR receiver_id=?) AND status IN ('pending','accepted','completed')`).all(me, me);
    const out = rows.map(e => {
      const last = db.prepare('SELECT * FROM messages WHERE exchange_id=? ORDER BY id DESC LIMIT 1').get(e.id);
      const count = db.prepare('SELECT COUNT(*) c FROM messages WHERE exchange_id=?').get(e.id).c;
      return { ...exchangeView(e, me), last: last || null, count };
    });
    out.sort((a, b) => (b.last?.created_at || b.updatedAt).localeCompare(a.last?.created_at || a.updatedAt));
    res.json(out);
  });

  app.get('/api/exchanges/:id/messages', auth, (req, res) => {
    const e = owned(req, res); if (!e) return;
    const after = Number(req.query.after) || 0;
    res.json(db.prepare('SELECT * FROM messages WHERE exchange_id=? AND id>? ORDER BY id').all(e.id, after));
  });

  app.post('/api/exchanges/:id/messages', auth, (req, res) => {
    const e = owned(req, res); if (!e) return;
    if (!['pending', 'accepted', 'completed'].includes(e.status)) return res.status(400).json({ error: 'This exchange is closed.' });
    const { kind = 'text', body = '', title = '', url = '' } = req.body || {};
    if (!['text', 'link', 'file'].includes(kind)) return res.status(400).json({ error: 'Unknown message type.' });
    if (kind === 'text' && !String(body).trim()) return res.status(400).json({ error: 'Message is empty.' });
    if (kind !== 'text' && !/^(https?:\/\/|\/uploads\/)/.test(url)) return res.status(400).json({ error: 'Please share a valid link.' });
    const info = db.prepare('INSERT INTO messages (exchange_id, sender_id, kind, body, title, url) VALUES (?,?,?,?,?,?)')
      .run(e.id, req.user.id, kind, String(body).slice(0, 2000), String(title).slice(0, 120), String(url).slice(0, 500));
    db.prepare(`UPDATE exchanges SET updated_at=datetime('now') WHERE id=?`).run(e.id);
    res.json(db.prepare('SELECT * FROM messages WHERE id=?').get(info.lastInsertRowid));
  });

  // File sharing: base64 data URL → saved on disk, max ~2 MB
  app.post('/api/upload', auth, (req, res) => {
    const { name = 'file', data = '' } = req.body || {};
    const m = /^data:([\w/.+-]+);base64,(.+)$/.exec(data);
    if (!m) return res.status(400).json({ error: 'Invalid file.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 2 * 1024 * 1024) return res.status(400).json({ error: 'Files must be under 2 MB.' });
    const safe = String(name).replace(/[^\w.-]+/g, '_').slice(-60);
    const file = `${crypto.randomBytes(6).toString('hex')}-${safe}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, file), buf);
    res.json({ url: `/uploads/${file}`, name: safe, size: buf.length });
  });

  // ── LEARNING STUDIO ────────────────────────────────────────
  app.get('/api/exchanges/:id/studio', auth, wrap(async (req, res) => {
    const e = owned(req, res); if (!e) return;
    if (['accepted', 'completed'].includes(e.status) && !e.plan) await buildPlan(e);
    const fresh = db.prepare('SELECT * FROM exchanges WHERE id=?').get(e.id);
    res.json({
      exchange: exchangeView(fresh, req.user.id),
      whiteboard: fresh.whiteboard || null,
      assignments: db.prepare('SELECT * FROM assignments WHERE exchange_id=? ORDER BY done, id DESC').all(e.id),
      notes: db.prepare(`SELECT n.*, u.name AS author FROM notes n JOIN users u ON u.id=n.author_id WHERE exchange_id=? ORDER BY n.id DESC`).all(e.id),
      sessions: db.prepare('SELECT * FROM sessions WHERE exchange_id=? ORDER BY id').all(e.id),
    });
  }));

  app.put('/api/exchanges/:id/whiteboard', auth, (req, res) => {
    const e = owned(req, res); if (!e) return;
    const data = String(req.body?.data || '');
    if (data && !data.startsWith('data:image/png;base64,')) return res.status(400).json({ error: 'Invalid drawing.' });
    if (data.length > 3_000_000) return res.status(400).json({ error: 'Drawing too large.' });
    db.prepare('UPDATE exchanges SET whiteboard=? WHERE id=?').run(data || null, e.id);
    res.json({ ok: true });
  });

  app.post('/api/exchanges/:id/assignments', auth, (req, res) => {
    const e = owned(req, res); if (!e) return;
    const { title = '', details = '', due = '', assignee = 'partner' } = req.body || {};
    if (!title.trim()) return res.status(400).json({ error: 'Give the assignment a title.' });
    const to = assignee === 'me' ? req.user.id : partnerOf(e, req.user.id);
    const info = db.prepare('INSERT INTO assignments (exchange_id, creator_id, assignee_id, title, details, due) VALUES (?,?,?,?,?,?)')
      .run(e.id, req.user.id, to, title.slice(0, 140), String(details).slice(0, 1000), String(due).slice(0, 20));
    res.json(db.prepare('SELECT * FROM assignments WHERE id=?').get(info.lastInsertRowid));
  });

  const ownedAssignment = (req, res) => {
    const a = db.prepare(`SELECT a.* FROM assignments a JOIN exchanges e ON e.id=a.exchange_id
      WHERE a.id=? AND (e.requester_id=? OR e.receiver_id=?)`).get(Number(req.params.id) || 0, req.user.id, req.user.id);
    if (!a) res.status(404).json({ error: 'Assignment not found.' });
    return a;
  };
  app.patch('/api/assignments/:id', auth, (req, res) => {
    const a = ownedAssignment(req, res); if (!a) return;
    db.prepare('UPDATE assignments SET done=? WHERE id=?').run(req.body?.done ? 1 : 0, a.id);
    res.json(db.prepare('SELECT * FROM assignments WHERE id=?').get(a.id));
  });
  app.delete('/api/assignments/:id', auth, (req, res) => {
    const a = ownedAssignment(req, res); if (!a) return;
    db.prepare('DELETE FROM assignments WHERE id=?').run(a.id);
    res.json({ ok: true });
  });

  app.post('/api/exchanges/:id/notes', auth, (req, res) => {
    const e = owned(req, res); if (!e) return;
    const { title = '', body = '' } = req.body || {};
    if (!String(body).trim()) return res.status(400).json({ error: 'Note is empty.' });
    const info = db.prepare('INSERT INTO notes (exchange_id, author_id, title, body) VALUES (?,?,?,?)').run(e.id, req.user.id, String(title).slice(0, 120), String(body).slice(0, 5000));
    res.json(db.prepare(`SELECT n.*, u.name AS author FROM notes n JOIN users u ON u.id=n.author_id WHERE n.id=?`).get(info.lastInsertRowid));
  });

  // ── SKILL PASSPORT ─────────────────────────────────────────
  function achievements(uid) {
    const pu = publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(uid));
    const n = (sql, ...a) => db.prepare(sql).get(...a).c;
    const completed = pu.swaps;
    const taught = n(`SELECT COUNT(*) c FROM exchanges WHERE status IN ('accepted','completed') AND (requester_id=? OR receiver_id=?)`, uid, uid);
    const sessions = n(`SELECT COUNT(*) c FROM sessions s JOIN exchanges e ON e.id=s.exchange_id WHERE e.requester_id=? OR e.receiver_id=?`, uid, uid);
    const msgs = n('SELECT COUNT(*) c FROM messages WHERE sender_id=?', uid);
    const endorsed = n('SELECT COUNT(*) c FROM endorsements WHERE user_id=?', uid);
    const list = [
      ['first_swap', 'First Swap', 'Complete your first exchange', completed, 1, 'Handshake'],
      ['mentor', 'Mentor', 'Teach in 2 exchanges', taught, 2, 'GraduationCap'],
      ['consistent', 'Consistent', 'Log 5 learning sessions', sessions, 5, 'Flame'],
      ['communicator', 'Communicator', 'Send 5 messages', msgs, 5, 'MessageCircle'],
      ['endorsed', 'Endorsed', 'Receive 3 endorsements', endorsed, 3, 'BadgeCheck'],
      ['polymath', 'Polymath', 'Offer 3 different skills', pu.offers.length, 3, 'Layers'],
      ['top_rated', 'Top Rated', 'Hold a 4.5★ average', pu.rating.count ? pu.rating.avg : 0, 4.5, 'Star'],
      ['veteran', 'Swap Veteran', 'Complete 3 exchanges', completed, 3, 'Trophy'],
    ];
    return list.map(([id, title, desc, value, goal, icon]) => ({ id, title, desc, icon, value, goal, earned: value >= goal }));
  }

  app.get('/api/passport/:userId', auth, (req, res) => {
    const u = db.prepare('SELECT * FROM users WHERE id=?').get(Number(req.params.userId) || 0);
    if (!u) return res.status(404).json({ error: 'Student not found.' });
    const done = db.prepare(`SELECT * FROM exchanges WHERE status='completed' AND (requester_id=? OR receiver_id=?) ORDER BY updated_at DESC`).all(u.id, u.id);
    const certificates = done.flatMap(e => {
      const iAmReq = e.requester_id === u.id;
      const partner = db.prepare('SELECT id, name, hue, avatar FROM users WHERE id=?').get(iAmReq ? e.receiver_id : e.requester_id);
      const learned = skillName(iAmReq ? e.receiver_skill : e.requester_skill);
      const taught = skillName(iAmReq ? e.requester_skill : e.receiver_skill);
      const sessions = db.prepare('SELECT COUNT(*) c FROM sessions WHERE exchange_id=?').get(e.id).c || e.sessions_done;
      const code = `LPY-${String(e.id).padStart(4, '0')}-${u.id}`;
      return [
        { code: `${code}-L`, role: 'Learner', skill: learned, partner: { ...partner }, date: e.updated_at, sessions, exchangeId: e.id },
        { code: `${code}-M`, role: 'Mentor', skill: taught, partner: { ...partner }, date: e.updated_at, sessions, exchangeId: e.id },
      ];
    });
    const endorsements = db.prepare(`SELECT s.id AS skillId, s.name AS skill, COUNT(*) AS count, GROUP_CONCAT(eu.name, '|') AS names
      FROM endorsements en JOIN skills s ON s.id=en.skill_id JOIN users eu ON eu.id=en.endorser_id
      WHERE en.user_id=? GROUP BY s.id ORDER BY count DESC`).all(u.id).map(r => ({ ...r, by: (r.names || '').split('|'), names: undefined }));
    const mine = db.prepare('SELECT skill_id FROM endorsements WHERE endorser_id=? AND user_id=?').all(req.user.id, u.id).map(r => r.skill_id);
    const partnered = !!db.prepare(`SELECT 1 FROM exchanges WHERE status IN ('accepted','completed')
      AND ((requester_id=? AND receiver_id=?) OR (requester_id=? AND receiver_id=?))`).get(req.user.id, u.id, u.id, req.user.id);
    res.json({ user: publicUser(u), certificates, endorsements, achievements: achievements(u.id), canEndorse: partnered && req.user.id !== u.id, myEndorsements: mine });
  });

  app.post('/api/endorse', auth, (req, res) => {
    const userId = Number(req.body?.userId) || 0, skillId = Number(req.body?.skillId) || 0;
    if (userId === req.user.id) return res.status(400).json({ error: 'You can’t endorse yourself.' });
    const partnered = db.prepare(`SELECT 1 FROM exchanges WHERE status IN ('accepted','completed')
      AND ((requester_id=? AND receiver_id=?) OR (requester_id=? AND receiver_id=?))`).get(req.user.id, userId, userId, req.user.id);
    if (!partnered) return res.status(403).json({ error: 'Only swap partners can endorse skills.' });
    if (!db.prepare(`SELECT 1 FROM user_skills WHERE user_id=? AND skill_id=? AND type='offer'`).get(userId, skillId)) return res.status(400).json({ error: 'They don’t offer that skill.' });
    const exists = db.prepare('SELECT id FROM endorsements WHERE endorser_id=? AND user_id=? AND skill_id=?').get(req.user.id, userId, skillId);
    if (exists) db.prepare('DELETE FROM endorsements WHERE id=?').run(exists.id);
    else db.prepare('INSERT INTO endorsements (endorser_id, user_id, skill_id) VALUES (?,?,?)').run(req.user.id, userId, skillId);
    res.json({ endorsed: !exists });
  });

  // ── ANALYTICS + SKILL WRAPPED ──────────────────────────────
  app.get('/api/analytics', auth, (req, res) => {
    const me = req.user.id;
    const ex = db.prepare(`SELECT * FROM exchanges WHERE requester_id=? OR receiver_id=?`).all(me, me);
    const live = ex.filter(e => ['accepted', 'completed'].includes(e.status));
    const ids = live.map(e => e.id);
    const sessions = ids.length ? db.prepare(`SELECT * FROM sessions WHERE exchange_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at`).all(...ids) : [];

    // sessions per week, last 8 weeks
    const now = Date.now(), WEEK = 7 * 864e5;
    const weekly = Array.from({ length: 8 }, (_, i) => {
      const start = now - (8 - i) * WEEK, end = start + WEEK;
      const count = sessions.filter(s => { const t = Date.parse(s.created_at.replace(' ', 'T') + 'Z'); return t >= start && t < end; }).length;
      return { label: new Date(end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), count };
    });

    const view = live.map(e => {
      const v = exchangeView(e, me);
      const a = db.prepare('SELECT COUNT(*) total, SUM(done) done FROM assignments WHERE exchange_id=?').get(e.id);
      return { id: e.id, status: e.status, partner: v.partner, iTeach: v.iTeach, iLearn: v.iLearn, sessions: e.sessions_done, assignments: { total: a.total, done: a.done || 0 } };
    });

    const learned = [...new Set(view.filter(v => v.status === 'completed').map(v => v.iLearn.name))];
    const taught = [...new Set(view.map(v => v.iTeach.name))];
    const minutes = sessions.reduce((s, x) => s + (x.minutes || 60), 0);

    // Skill Wrapped facts
    const bySkill = {}, byPartner = {}, byDay = {};
    for (const s of sessions) {
      const v = view.find(x => x.id === s.exchange_id);
      if (!v) continue;
      bySkill[v.iLearn.name] = (bySkill[v.iLearn.name] || 0) + 1;
      byPartner[v.partner.name] = (byPartner[v.partner.name] || 0) + 1;
      const d = DAYS[new Date(s.created_at.replace(' ', 'T') + 'Z').getUTCDay()];
      byDay[d] = (byDay[d] || 0) + 1;
    }
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || null;
    const myCount = ex.filter(e => e.status === 'completed').length;
    const allCounts = db.prepare(`SELECT u.id, (SELECT COUNT(*) FROM exchanges e WHERE e.status='completed' AND (e.requester_id=u.id OR e.receiver_id=u.id)) c FROM users u`).all();
    const beaten = allCounts.filter(r => r.c < myCount).length;
    const percentile = Math.max(1, 100 - Math.round((beaten / Math.max(1, allCounts.length)) * 100));
    const pu = publicUser(req.user);

    res.json({
      totals: {
        hours: Math.round(minutes / 6) / 10, sessions: sessions.length,
        active: ex.filter(e => e.status === 'accepted').length, completed: myCount,
        pending: ex.filter(e => e.status === 'pending').length,
        learned: learned.length, taught: taught.length,
        messages: db.prepare('SELECT COUNT(*) c FROM messages WHERE sender_id=?').get(me).c,
        endorsements: db.prepare('SELECT COUNT(*) c FROM endorsements WHERE user_id=?').get(me).c,
        rating: pu.rating,
      },
      weekly,
      exchanges: view,
      skills: { learned, taught },
      wrapped: {
        name: pu.name.split(' ')[0],
        minutes,
        topSkill: top(bySkill)?.[0] || learned[0] || pu.wants[0]?.name || null,
        topPartner: top(byPartner)?.[0] || null,
        topDay: top(byDay)?.[0] || null,
        sessions: sessions.length,
        partners: new Set(view.map(v => v.partner.id)).size,
        learned, taught,
        percentile,
        rating: pu.rating,
      },
    });
  });
}
