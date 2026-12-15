# Looply — Learn. Teach. Repeat.

> A money-free skill exchange marketplace for university students.
> Built for the **AIRICE ’26 Vibe Coding Challenge** · Air University, Karachi Campus.

Students list the skills they **can teach** and the skills they **want to learn**. Looply finds **perfect two-way swaps**, such as a designer who wants Python matched with a Python developer who wants design, and shows them trading places in an animation. It also finds 3-way swap chains when no direct swap exists, and it supports each exchange from the first chat to the final certificate. No money changes hands at any point.

![Landing](docs/landing.png)

| Matches | Learning Studio | Skill Passport |
|---|---|---|
| ![](docs/matches.png) | ![](docs/studio.png) | ![](docs/passport.png) |

---

## ✨ Mandatory features

| Requirement | How Looply covers it |
|---|---|
| **Student Profile** | Sign up and log in (JWT and bcrypt). Profile with department, semester, bio, avatar, weekly availability, meeting mode, and skills offered/wanted with levels. Includes a profile-strength meter. |
| **Skill Marketplace** | Browse every skill by category, with how many students teach and want it. Switch to a **Students** view. |
| **Search & Filter** | Search by skill, name or department. Filter by category, teacher level, department and meeting mode. Sort by best match, rating or newest. |
| **Skill Matching** | A scoring engine (0–100) built on two-way skill fit, teacher level, shared free days, meeting mode, ratings and department. Each match explains *why* it was suggested, and 3-way **swap chains** cover cases with no direct match. |
| **Exchange Requests** | Propose, accept, decline or withdraw. Accepting plays an animated **swap confirmation** in which the two skills visibly change sides. |
| **Exchange Dashboard** | Pending, Active, Completed and Closed tabs, with session logging, a learning plan, completion and ratings. |
| **UI / UX** | A “blue sky” design: sky gradients with drifting clouds, a real hero photo slot, hand-drawn avatars, real product mock-ups, torn-paper headline highlights, pastel cards and pill buttons. Fully responsive, with a mobile tab bar. |

## 🧩 Additional modules

| Module | Features |
|---|---|
| **Messages** | Chat per exchange, **resource sharing** (links and file uploads up to 2 MB), automatic refresh every 3 seconds |
| **Learning Studio** | Shared **whiteboard** (pen colours, eraser, undo, save, PNG export), **assignments** (assign to self or partner, due dates, mark done), **session notes**, 4-week learning plan |
| **Skill Passport** | Printable **certificates** (one as learner, one as mentor, per completed swap), **endorsements** from swap partners, 8 **achievements** with progress bars |
| **Analytics** | Hours, sessions, skills learned/taught, sessions-per-week chart, per-swap progress, and **Skill Wrapped**: a story-style yearly recap |
| **Multi-language** | **English, اردو (Urdu), العربية (Arabic)**, with a full right-to-left layout and Nastaliq/Arabic fonts |
| **AI** (optional) | Skill suggestions from your bio, “Write it for me” request messages, and AI 4-week learning plans. Works with a Claude or Gemini key, with rule-based fallbacks when there is no key. |

---

## 🧱 Tech stack

- **Frontend:** React 18, Vite, React Router, lucide icons, a hand-written CSS design system, DiceBear “notionists” avatars (CC0), and self-hosted Plus Jakarta Sans, Inter, Noto Nastaliq Urdu and Noto Sans Arabic fonts. It works offline.
- **Backend:** Node.js, Express and a REST API with JWT authentication.
- **Database:** SQLite via Node’s built-in **`node:sqlite`**. Nothing needs compiling, and the database is created and seeded automatically.

```
server/
  index.js     core API: auth, profiles, marketplace, matching, exchanges, AI
  modules.js   Messages, Learning Studio, Skill Passport, Analytics
  matching.js  ⭐ matching engine + swap chains
  db.js        schema (10 tables)
  ai.js        AI features with fallbacks
  seed.js      16 demo students with realistic history
client/src/
  pages/       Landing, Auth, Discover, Matches, Exchanges, Messages, Studio, Passport, Analytics, Profile
  components/  Nav (+ language switch), SwapAnim, RequestModal, SkillPicker, UI kit
  lib/         api client, auth/toast context, i18n (en/ur/ar)
```

## 🚀 Setup

**Requirements:** Node.js **22.13 or newer** (Node 22 LTS or 24). No Visual Studio, Python or database server is needed.

```bash
npm run setup   # install server + client packages
npm run dev     # API on :4000, app on http://localhost:5173
```
- `npm start` builds the client and serves everything on http://localhost:4000.
- `npm run seed` resets the demo data.
- Optional AI: copy `.env.example` to `.env` and add `ANTHROPIC_API_KEY` or `GEMINI_API_KEY`.

### Demo accounts (password `demo1234`)
| Account | Teaches | Wants |
|---|---|---|
| ayesha@au.edu.pk | Graphic Designing, Canva | Python, Data Analysis |
| hamza@au.edu.pk | Python Programming | Graphic Designing |
| sara@au.edu.pk | Video Editing | Digital Marketing |

Ayesha and Hamza are the example scenario from the problem statement. Ayesha also has an active swap with Ali (chat, assignments, notes), a completed swap with Mahnoor (certificates, endorsements), and an incoming request from Fatima to accept live.

### Hero photo
Put any real photo of students at **`client/public/hero.jpg`** (portrait-ish, about 900×1000). The landing page shows it with live product cards on top. Without it, the landing page shows the product mock-up instead.
A free photo from Unsplash or Pexels (search “students studying together”) or your own campus photo works well.

## 🎬 Demo flow
1. Landing page: the hero shows the animated swap and the product preview.
2. Log in as **Ayesha**, open **Matches**, and see Hamza as a perfect swap with the animation, plus swap chains.
3. **Marketplace**: search, filter, then **Propose swap** and **Write it for me**.
4. **Exchanges**: accept Fatima’s request to play the swap animation, then open the studio.
5. **Learning Studio** (with Ali): draw on the whiteboard, add an assignment, write a note.
6. **Messages**: chat and share a link or file.
7. **Skill Passport**: open and print a certificate, show endorsements and achievements.
8. **Analytics**: show the charts, then **Play my Skill Wrapped**.
9. Switch the language to **اردو** or **العربية** to show the right-to-left layout.

## 🧠 Matching in one line
`I can teach them = my offers ∩ their wants`, `they can teach me = their offers ∩ my wants`. If both are non-empty, it is a **perfect swap**. The score then adds points for extra overlapping skills, teacher level, shared free days, compatible meeting mode, rating and department.

## 🔒 Notes
- No secrets are committed. `.env`, the database and uploads are git-ignored.
- No monetary transactions. Reputation comes from ratings and endorsements.
