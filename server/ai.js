// ─────────────────────────────────────────────────────────────
//  AI helpers. Works with an Anthropic (Claude) or Google Gemini key
//  from .env. With no key, every feature falls back to a smart
//  rule-based version so the app is always fully functional.
// ─────────────────────────────────────────────────────────────

const ANTHROPIC_KEY = () => process.env.ANTHROPIC_API_KEY;
const GEMINI_KEY = () => process.env.GEMINI_API_KEY;

export function aiEnabled() {
  return Boolean(ANTHROPIC_KEY() || GEMINI_KEY());
}

async function callLLM(prompt, maxTokens = 900) {
  if (ANTHROPIC_KEY()) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': ANTHROPIC_KEY(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5',
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}`);
    const data = await res.json();
    return data.content?.map(c => c.text || '').join('') || '';
  }
  if (GEMINI_KEY()) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY()}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  }
  throw new Error('No AI key configured');
}

function extractJSON(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('No JSON in AI response');
  return JSON.parse(m[0]);
}

// ── 1. Suggest skills from a free-text bio ─────────────────────
const KEYWORDS = {
  'Python Programming': ['python', 'django', 'flask', 'automation', 'script'],
  'JavaScript': ['javascript', 'js', 'node'], 'React': ['react', 'frontend'],
  'Web Development': ['website', 'web', 'html', 'css', 'portfolio site'],
  'Machine Learning': ['ml', 'machine learning', 'ai', 'model'],
  'Flutter': ['flutter', 'mobile app', 'android', 'ios', 'app'],
  'Java': ['java'], 'C++': ['c++', 'cpp', 'competitive programming'],
  'SQL & Databases': ['sql', 'database', 'mysql', 'postgres'],
  'Git & GitHub': ['git', 'github', 'open source'],
  'Graphic Designing': ['design', 'poster', 'graphic', 'photoshop', 'illustrator'],
  'UI/UX Design': ['ui', 'ux', 'product design', 'user experience'], 'Figma': ['figma'],
  'Logo & Branding': ['logo', 'brand', 'branding'], 'Canva': ['canva'], 'Illustration': ['illustrat', 'drawing', 'sketch'],
  'Video Editing': ['video', 'vlog', 'youtube', 'edit', 'reels', 'film'],
  'Motion Graphics': ['motion', 'animation', 'animate'], 'Photography': ['photo', 'camera', 'shoot'],
  'Podcasting': ['podcast'], 'Digital Marketing': ['marketing', 'ads', 'campaign', 'grow'],
  'SEO': ['seo', 'google ranking', 'blog'], 'Social Media Marketing': ['instagram', 'social media', 'tiktok'],
  'Content Writing': ['writing', 'blog', 'article', 'write'], 'Copywriting': ['copy', 'captions'],
  'Excel': ['excel', 'spreadsheet'], 'Power BI': ['power bi', 'dashboard'], 'Data Analysis': ['data', 'analysis', 'analytics'],
  'Statistics': ['statistics', 'stats'], 'Public Speaking': ['speaking', 'debate', 'presentation', 'mun'],
  'English Communication': ['english', 'communication'], 'Resume Writing': ['resume', 'cv'], 'Leadership': ['lead', 'society', 'president', 'team'],
  'Guitar': ['guitar', 'music'], 'Calligraphy': ['calligraphy'], 'Creative Writing': ['story', 'poem', 'creative writing'], 'Urdu Poetry': ['urdu', 'shayari', 'poetry'],
};
const WANT_HINTS = /(want|wish|hope|learn|curious|need|struggle|finally|bad at|terrible|weak|help with|interested)/i;

function ruleSuggest(bio, catalogNames) {
  const sentences = bio.toLowerCase().split(/[.!?\n]+/);
  const offers = new Set(), wants = new Set();
  for (const s of sentences) {
    const isWant = WANT_HINTS.test(s);
    for (const [skill, keys] of Object.entries(KEYWORDS)) {
      if (!catalogNames.includes(skill)) continue;
      if (keys.some(k => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(s))) {
        (isWant ? wants : offers).add(skill);
      }
    }
  }
  for (const w of wants) offers.delete(w);
  return { offers: [...offers].slice(0, 5), wants: [...wants].slice(0, 5) };
}

export async function suggestSkills(bio, catalogNames) {
  if (aiEnabled()) {
    try {
      const text = await callLLM(`A university student wrote this bio:\n"""${bio}"""\n\nFrom ONLY this list of skills: ${catalogNames.join(', ')}\n\nInfer which skills they can TEACH (offers) and which they want to LEARN (wants). Return only JSON: {"offers": [...], "wants": [...]} with at most 5 each, names copied exactly from the list.`, 300);
      const j = extractJSON(text);
      const ok = n => catalogNames.includes(n);
      return { offers: (j.offers || []).filter(ok), wants: (j.wants || []).filter(ok), source: 'ai' };
    } catch (e) { console.warn('[ai] suggest fallback:', e.message); }
  }
  return { ...ruleSuggest(bio, catalogNames), source: 'rules' };
}

// ── 2. Draft a friendly swap request ────────────────────────────
export async function draftRequest(me, other, mySkill, theirSkill) {
  if (aiEnabled()) {
    try {
      const text = await callLLM(`Write a short, warm, casual message (max 55 words, no subject line, no placeholders) from university student ${me.name} to ${other.name} proposing a skill swap: ${me.name} will teach ${mySkill} and wants to learn ${theirSkill}. Context about ${other.name}: "${other.bio}". Suggest meeting on ${(me.availability.filter(d => other.availability.includes(d))[0]) || 'a day that suits them'}. Return only the message.`, 200);
      return { message: text.trim().replace(/^"|"$/g, ''), source: 'ai' };
    } catch (e) { console.warn('[ai] draft fallback:', e.message); }
  }
  const FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const day = FULL[me.availability.find(d => other.availability.includes(d))];
  const first = other.name.split(' ')[0];
  return {
    message: `Hi ${first}! I saw you're great at ${theirSkill} — and you're looking to learn ${mySkill}, which I can teach. Want to swap? ${day ? `We're both free on ${day}s, ` : ''}maybe an hour a week each way. Let me know! 🙌`,
    source: 'template',
  };
}

// ── 3. Generate a 4-week learning plan for an accepted exchange ─
const STAGES = [
  ['Foundations', s => `Core concepts of ${s}, setting up tools, first tiny exercise`],
  ['Core techniques', s => `The 20% of ${s} used 80% of the time — guided practice`],
  ['Build something', s => `Mini project using ${s} with live feedback`],
  ['Showcase & next steps', s => `Polish the project, review mistakes, resources to keep going in ${s}`],
];

export async function learningPlan({ aName, aSkill, bName, bSkill, days = [] }) {
  if (aiEnabled()) {
    try {
      const text = await callLLM(`Create a 4-week peer skill-exchange plan between two university students.
${aName} teaches ${aSkill} to ${bName}. ${bName} teaches ${bSkill} to ${aName}.
Each week has one short session for each direction (45 minutes).
Return ONLY JSON: {"weeks":[{"week":1,"title":"...","a":"what ${aName} teaches this week (one sentence)","b":"what ${bName} teaches this week (one sentence)","homework":"one small task"}], "tips":["...","..."]}`, 900);
      const j = extractJSON(text);
      if (Array.isArray(j.weeks) && j.weeks.length) return { ...j, source: 'ai' };
    } catch (e) { console.warn('[ai] plan fallback:', e.message); }
  }
  return {
    weeks: STAGES.map(([title, f], i) => ({
      week: i + 1, title, a: f(aSkill), b: f(bSkill),
      homework: i === 2 ? 'Finish your mini project draft before next session' : 'Spend 30 minutes practising what you learned',
    })),
    tips: [
      days.length ? `Lock in ${days[0]} as your swap day — consistency beats intensity.` : 'Pick one fixed day a week — consistency beats intensity.',
      'Teach by doing: let your partner drive, you guide.',
      'Mark each session as done to keep your streak visible.',
    ],
    source: 'template',
  };
}
