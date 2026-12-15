// Seed data — a realistic campus so the marketplace is alive on first run.
// Every demo account uses the password: demo1234
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { db, createSchema, resetSchema, findOrCreateSkill, transaction } from './db.js';

export const CATALOG = {
  'Programming': ['Python Programming', 'JavaScript', 'React', 'Java', 'C++', 'Web Development', 'Flutter', 'SQL & Databases', 'Machine Learning', 'Git & GitHub'],
  'Design': ['Graphic Designing', 'UI/UX Design', 'Figma', 'Illustration', 'Logo & Branding', 'Canva'],
  'Video & Media': ['Video Editing', 'Motion Graphics', 'Photography', 'Premiere Pro', 'After Effects', 'Podcasting'],
  'Marketing': ['Digital Marketing', 'SEO', 'Social Media Marketing', 'Content Writing', 'Copywriting', 'Google Ads'],
  'Data': ['Excel', 'Power BI', 'Data Analysis', 'Statistics'],
  'Soft Skills': ['Public Speaking', 'English Communication', 'Resume Writing', 'Leadership'],
  'Creative': ['Guitar', 'Calligraphy', 'Creative Writing', 'Urdu Poetry'],
};

const STUDENTS = [
  // The exact pair from the problem statement — a perfect two-way swap.
  { name: 'Ayesha Khan', dept: 'BS Computer Science', sem: 3, hue: 330,
    bio: 'Freelance designer on Fiverr for two years. I love bold posters and brand identities. Want to finally learn to code my own tools.',
    days: ['Mon', 'Wed', 'Fri'], mode: 'Both',
    offers: [['Graphic Designing', 'Expert'], ['Canva', 'Expert'], ['Logo & Branding', 'Intermediate']],
    wants: [['Python Programming', 'Beginner'], ['Data Analysis', 'Beginner']] },
  { name: 'Hamza Siddiqui', dept: 'BS Computer Science', sem: 5, hue: 205,
    bio: 'Python nerd — automation scripts, Django and a bit of ML. My project posters look terrible, need design help.',
    days: ['Mon', 'Tue', 'Fri'], mode: 'Both',
    offers: [['Python Programming', 'Expert'], ['Machine Learning', 'Intermediate'], ['Git & GitHub', 'Expert']],
    wants: [['Graphic Designing', 'Beginner'], ['Public Speaking', 'Beginner']] },
  // A three-way swap chain: Sara → Bilal → Zainab → Sara
  { name: 'Sara Ahmed', dept: 'BS Media Sciences', sem: 4, hue: 15,
    bio: 'I edit vlogs and short films for campus societies. Want to grow my channel properly.',
    days: ['Tue', 'Thu', 'Sat'], mode: 'Online',
    offers: [['Video Editing', 'Expert'], ['Premiere Pro', 'Expert'], ['Photography', 'Intermediate']],
    wants: [['Digital Marketing', 'Beginner'], ['SEO', 'Beginner']] },
  { name: 'Bilal Raza', dept: 'BBA', sem: 6, hue: 140,
    bio: 'Run social media for two startups. Meta & Google Ads certified. Curious about product design.',
    days: ['Tue', 'Wed', 'Thu'], mode: 'Both',
    offers: [['Digital Marketing', 'Expert'], ['Social Media Marketing', 'Expert'], ['Google Ads', 'Intermediate']],
    wants: [['UI/UX Design', 'Beginner'], ['Figma', 'Beginner']] },
  { name: 'Zainab Hussain', dept: 'BS Software Engineering', sem: 7, hue: 265,
    bio: 'Product designer intern. Figma is my second home. Want to make reels for my design portfolio.',
    days: ['Thu', 'Sat', 'Sun'], mode: 'Online',
    offers: [['UI/UX Design', 'Expert'], ['Figma', 'Expert'], ['Illustration', 'Intermediate']],
    wants: [['Video Editing', 'Beginner'], ['Motion Graphics', 'Beginner']] },
  { name: 'Usman Tariq', dept: 'BS Computer Science', sem: 6, hue: 45,
    bio: 'Full-stack JS developer. Built three hackathon winning apps. My English presentations need work.',
    days: ['Mon', 'Wed', 'Sat'], mode: 'On-campus',
    offers: [['JavaScript', 'Expert'], ['React', 'Expert'], ['Web Development', 'Expert']],
    wants: [['English Communication', 'Intermediate'], ['Public Speaking', 'Beginner'], ['UI/UX Design', 'Beginner']] },
  { name: 'Mahnoor Ali', dept: 'BS English', sem: 5, hue: 350,
    bio: 'Debater and MUN chair. I write for the university magazine. Want to understand websites and data.',
    days: ['Mon', 'Wed', 'Thu'], mode: 'Both',
    offers: [['Public Speaking', 'Expert'], ['English Communication', 'Expert'], ['Creative Writing', 'Expert']],
    wants: [['Web Development', 'Beginner'], ['Canva', 'Beginner']] },
  { name: 'Ali Hassan', dept: 'BS Data Science', sem: 4, hue: 180,
    bio: 'Dashboards, Excel wizardry and stats. Want to edit my own explainer videos.',
    days: ['Tue', 'Fri', 'Sun'], mode: 'Online',
    offers: [['Excel', 'Expert'], ['Power BI', 'Expert'], ['Data Analysis', 'Intermediate'], ['Statistics', 'Intermediate']],
    wants: [['Video Editing', 'Beginner'], ['Python Programming', 'Intermediate']] },
  { name: 'Fatima Noor', dept: 'BS Software Engineering', sem: 2, hue: 300,
    bio: 'Mobile dev beginner but strong in Java. Love calligraphy on weekends.',
    days: ['Sat', 'Sun'], mode: 'Online',
    offers: [['Java', 'Intermediate'], ['Calligraphy', 'Expert']],
    wants: [['Flutter', 'Beginner'], ['Graphic Designing', 'Beginner']] },
  { name: 'Ahmed Javed', dept: 'BS Computer Science', sem: 8, hue: 220,
    bio: 'Flutter developer with 4 apps on Play Store. Learning to market them.',
    days: ['Mon', 'Thu', 'Fri'], mode: 'Both',
    offers: [['Flutter', 'Expert'], ['C++', 'Expert'], ['SQL & Databases', 'Intermediate']],
    wants: [['Digital Marketing', 'Beginner'], ['SEO', 'Beginner'], ['Copywriting', 'Beginner']] },
  { name: 'Hira Shah', dept: 'BS Media Sciences', sem: 3, hue: 25,
    bio: 'Motion designer — After Effects is my playground. Want to learn to code interactive stuff.',
    days: ['Wed', 'Fri', 'Sat'], mode: 'Online',
    offers: [['Motion Graphics', 'Expert'], ['After Effects', 'Expert']],
    wants: [['JavaScript', 'Beginner'], ['Python Programming', 'Beginner']] },
  { name: 'Danish Iqbal', dept: 'BBA', sem: 7, hue: 95,
    bio: 'SEO and content strategist. I write blogs that rank. Want to make my own website.',
    days: ['Tue', 'Thu'], mode: 'Both',
    offers: [['SEO', 'Expert'], ['Content Writing', 'Expert'], ['Copywriting', 'Intermediate']],
    wants: [['Web Development', 'Beginner'], ['Flutter', 'Beginner']] },
  { name: 'Areeba Malik', dept: 'BS Psychology', sem: 5, hue: 320,
    bio: 'Guitarist and podcast host. Help people with resumes in my free time.',
    days: ['Fri', 'Sat', 'Sun'], mode: 'On-campus',
    offers: [['Guitar', 'Expert'], ['Podcasting', 'Intermediate'], ['Resume Writing', 'Expert']],
    wants: [['Photography', 'Beginner'], ['Excel', 'Beginner']] },
  { name: 'Saad Qureshi', dept: 'BS Cyber Security', sem: 6, hue: 0,
    bio: 'Linux, Git, and a little bit of everything backend. Want to be better at leading teams.',
    days: ['Mon', 'Tue', 'Wed'], mode: 'Both',
    offers: [['Git & GitHub', 'Expert'], ['SQL & Databases', 'Expert'], ['C++', 'Intermediate']],
    wants: [['Leadership', 'Beginner'], ['Urdu Poetry', 'Beginner']] },
  { name: 'Iqra Farooq', dept: 'BS English', sem: 8, hue: 280,
    bio: 'Urdu poetry and leadership — president of the literary society. Want to learn databases for my thesis.',
    days: ['Tue', 'Wed', 'Thu'], mode: 'On-campus',
    offers: [['Urdu Poetry', 'Expert'], ['Leadership', 'Expert'], ['Creative Writing', 'Intermediate']],
    wants: [['SQL & Databases', 'Beginner'], ['Data Analysis', 'Beginner']] },
  { name: 'Omar Sheikh', dept: 'BS Computer Science', sem: 2, hue: 160,
    bio: 'First-year who learns fast. Decent photographer, want to get into ML.',
    days: ['Sat', 'Sun', 'Wed'], mode: 'Both',
    offers: [['Photography', 'Intermediate'], ['Canva', 'Intermediate']],
    wants: [['Machine Learning', 'Beginner'], ['Python Programming', 'Beginner'], ['Guitar', 'Beginner']] },
];

const AVATARS = {
  Ayesha: 'Jade', Hamza: 'Felix', Sara: 'Zara', Bilal: 'Milo', Zainab: 'Iris', Usman: 'Leo', Mahnoor: 'Maya', Ali: 'Kian',
  Fatima: 'Noor', Ahmed: 'Ezra', Hira: 'Luna', Danish: 'Arlo', Areeba: 'Riya', Saad: 'Omar', Iqra: 'Sana', Omar: 'Nova',
};

// Bump this whenever the schema changes: an older database file is rebuilt automatically.
const SCHEMA_VERSION = 4;

export function seed({ reset = false } = {}) {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (reset || version !== SCHEMA_VERSION) {
    if (version && version !== SCHEMA_VERSION) console.log(`↻ Old database (v${version}) found — rebuilding for v${SCHEMA_VERSION}`);
    resetSchema();
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  } else createSchema();
  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count > 0) return false;

  transaction(() => {
    for (const [category, skills] of Object.entries(CATALOG)) {
      for (const s of skills) findOrCreateSkill(s, category);
    }
    const hash = bcrypt.hashSync('demo1234', 10);
    const insertUser = db.prepare(`INSERT INTO users (name,email,password_hash,department,semester,bio,availability,mode,hue,avatar)
                                   VALUES (?,?,?,?,?,?,?,?,?,?)`);
    const insertUS = db.prepare('INSERT INTO user_skills (user_id, skill_id, type, level) VALUES (?,?,?,?)');
    const sid = (n) => db.prepare('SELECT id FROM skills WHERE name=?').get(n).id;
    const ids = {};
    for (const s of STUDENTS) {
      const email = s.name.split(' ')[0].toLowerCase() + '@au.edu.pk';
      const id = insertUser.run(s.name, email, hash, s.dept, s.sem, s.bio, JSON.stringify(s.days), s.mode, s.hue, AVATARS[s.name.split(' ')[0]] || '').lastInsertRowid;
      ids[s.name.split(' ')[0]] = id;
      for (const [n, l] of s.offers) insertUS.run(id, sid(n), 'offer', l);
      for (const [n, l] of s.wants) insertUS.run(id, sid(n), 'want', l);
    }

    // Some history so dashboards and ratings aren't empty
    const ex = db.prepare(`INSERT INTO exchanges (requester_id, receiver_id, requester_skill, receiver_skill, message, status, sessions_done, created_at, updated_at)
                           VALUES (?,?,?,?,?,?,?, datetime('now', ?), datetime('now', ?))`);
    const rate = db.prepare('INSERT INTO ratings (exchange_id, rater_id, ratee_id, stars, review) VALUES (?,?,?,?,?)');

    const e1 = ex.run(ids.Mahnoor, ids.Usman, sid('English Communication'), sid('Web Development'), 'Let’s swap! I can help you nail presentations.', 'completed', 4, '-20 days', '-3 days').lastInsertRowid;
    rate.run(e1, ids.Mahnoor, ids.Usman, 5, 'Usman explained HTML/CSS so clearly. Built my first portfolio!');
    rate.run(e1, ids.Usman, ids.Mahnoor, 5, 'My FYP presentation went great thanks to Mahnoor.');
    const e2 = ex.run(ids.Ali, ids.Hamza, sid('Excel'), sid('Python Programming'), 'Pandas for Excel tricks?', 'completed', 4, '-30 days', '-10 days').lastInsertRowid;
    rate.run(e2, ids.Ali, ids.Hamza, 5, 'Patient teacher, great notebooks.');
    rate.run(e2, ids.Hamza, ids.Ali, 4, 'Pivot tables finally make sense.');
    const e3 = ex.run(ids.Iqra, ids.Saad, sid('Leadership'), sid('SQL & Databases'), '', 'completed', 3, '-25 days', '-6 days').lastInsertRowid;
    rate.run(e3, ids.Iqra, ids.Saad, 5, 'Saad is a databases legend.');
    rate.run(e3, ids.Saad, ids.Iqra, 5, 'Learned a lot about running a team.');
    ex.run(ids.Danish, ids.Ahmed, sid('SEO'), sid('Flutter'), 'Your apps + my SEO = 🚀', 'accepted', 1, '-5 days', '-4 days');
    ex.run(ids.Omar, ids.Areeba, sid('Photography'), sid('Guitar'), 'I’ll shoot your podcast covers if you teach me chords!', 'pending', 0, '-1 days', '-1 days');
    // ── Ayesha's own history so every module has data in the demo ──
    const e4 = ex.run(ids.Ayesha, ids.Mahnoor, sid('Canva'), sid('English Communication'), 'Canva for presentation skills?', 'completed', 5, '-40 days', '-12 days').lastInsertRowid;
    rate.run(e4, ids.Mahnoor, ids.Ayesha, 5, 'Ayesha made Canva feel effortless. My society posters look pro now!');
    rate.run(e4, ids.Ayesha, ids.Mahnoor, 5, 'Mahnoor fixed my presentation nerves in five sessions.');
    const e5 = ex.run(ids.Ayesha, ids.Ali, sid('Canva'), sid('Data Analysis'), 'I’ll help with your dashboards’ design if you teach me data!', 'accepted', 3, '-16 days', '-1 days').lastInsertRowid;

    // session log (drives analytics charts)
    const ses = db.prepare(`INSERT INTO sessions (exchange_id, minutes, created_at) VALUES (?, ?, datetime('now', ?))`);
    const logSessions = (exId, days) => days.forEach(d => ses.run(exId, 60, `-${d} days`));
    logSessions(e1, [19, 14, 9, 4]); logSessions(e2, [28, 22, 16, 11]); logSessions(e3, [24, 15, 7]);
    logSessions(e4, [38, 33, 26, 19, 13]); logSessions(e5, [14, 8, 2]);

    // messages & shared resources
    const msg = db.prepare(`INSERT INTO messages (exchange_id, sender_id, kind, body, title, url, created_at) VALUES (?,?,?,?,?,?, datetime('now', ?))`);
    msg.run(e5, ids.Ayesha, 'text', 'Hey Ali! Ready for Thursday? I made a Canva template for your Power BI report cover 🎨', '', '', '-3 days');
    msg.run(e5, ids.Ali, 'text', 'Love it! I’ll bring a sample dataset — we’ll do pivot tables first.', '', '', '-3 days');
    msg.run(e5, ids.Ali, 'link', 'Watch this before our session', 'Pandas in 10 minutes (official guide)', 'https://pandas.pydata.org/docs/user_guide/10min.html', '-2 days');
    msg.run(e5, ids.Ayesha, 'text', 'Done! The groupby part finally clicked. See you Friday?', '', '', '-1 days');
    msg.run(e4, ids.Mahnoor, 'text', 'Thank you for everything Ayesha — the certificate is on my LinkedIn now 😄', '', '', '-11 days');

    // Learning Studio: assignments + notes
    const asg = db.prepare('INSERT INTO assignments (exchange_id, creator_id, assignee_id, title, details, due, done) VALUES (?,?,?,?,?,?,?)');
    asg.run(e5, ids.Ali, ids.Ayesha, 'Clean the sample sales dataset', 'Remove duplicates and fix the date column.', '2026-12-18', 1);
    asg.run(e5, ids.Ali, ids.Ayesha, 'Build one pivot table by region', 'Total sales per region per month.', '2026-12-20', 0);
    asg.run(e5, ids.Ayesha, ids.Ali, 'Redesign your dashboard header in Canva', 'Use the brand kit I shared.', '2026-12-19', 0);
    const note = db.prepare(`INSERT INTO notes (exchange_id, author_id, title, body, created_at) VALUES (?,?,?,?, datetime('now', ?))`);
    note.run(e5, ids.Ayesha, 'Session 3 — groupby & pivots', '• df.groupby("region")["sales"].sum()\n• pivot_table(index, columns, values, aggfunc)\n• Always check df.info() first!', '-2 days');
    note.run(e5, ids.Ali, 'Session 2 — Canva brand kit', 'Colours: navy + amber. Font pair: Poppins / Inter. Keep 24px margins.', '-8 days');

    // Skill Passport endorsements
    const end = db.prepare('INSERT INTO endorsements (endorser_id, user_id, skill_id) VALUES (?,?,?)');
    end.run(ids.Mahnoor, ids.Ayesha, sid('Canva')); end.run(ids.Mahnoor, ids.Ayesha, sid('Graphic Designing'));
    end.run(ids.Ali, ids.Ayesha, sid('Canva')); end.run(ids.Ayesha, ids.Mahnoor, sid('English Communication'));
    end.run(ids.Mahnoor, ids.Usman, sid('Web Development')); end.run(ids.Ali, ids.Hamza, sid('Python Programming'));

    // Incoming request for the demo account (Ayesha) to accept live in the demo
    ex.run(ids.Fatima, ids.Ayesha, sid('Calligraphy'), sid('Graphic Designing'), 'Hi Ayesha! I can teach you Arabic & Urdu calligraphy in exchange for design basics.', 'pending', 0, '-2 hours', '-2 hours');
  });
  return true;
}

// `npm run seed` → wipe and reseed
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seed({ reset: process.argv.includes('--reset') });
  console.log('✔ Database seeded. Demo password for every account: demo1234');
}
