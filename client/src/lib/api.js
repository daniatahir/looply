// Tiny fetch wrapper that attaches the JWT and surfaces server error messages.
const TOKEN_KEY = 'tandem_token';

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch {} },
};

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const t = tokenStore.get();
  if (t) headers.Authorization = `Bearer ${t}`;
  const res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

// Category visual identity — lucide icon + muted tint
export const CATEGORY_STYLE = {
  'Programming': { img: 'laptop', pastel: 'pastel-aqua', icon: 'Code2', tint: 'var(--t-sky)', color: '#2f6fed' },
  'Design': { img: 'artist_palette', pastel: 'pastel-pink', icon: 'PenTool', tint: 'var(--t-rose)', color: '#d1456b' },
  'Video & Media': { img: 'clapper_board', pastel: 'pastel-peach', icon: 'Clapperboard', tint: 'var(--t-clay)', color: '#c2622d' },
  'Marketing': { img: 'megaphone', pastel: 'pastel-mint', icon: 'Megaphone', tint: 'var(--t-sage)', color: '#2f8a5b' },
  'Data': { img: 'bar_chart', pastel: 'pastel-lav', icon: 'BarChart3', tint: 'var(--t-lilac)', color: '#6a4fd1' },
  'Soft Skills': { img: 'microphone', pastel: 'pastel-lemon', icon: 'Mic', tint: 'var(--t-sand)', color: '#a7731b' },
  'Creative': { img: 'guitar', pastel: 'pastel-pink', icon: 'Music2', tint: 'var(--t-plum)', color: '#9a3fa0' },
  'Other': { img: 'sparkles', pastel: 'pastel-aqua', icon: 'Sparkles', tint: 'var(--bg-2)', color: '#5b5852' },
};
export const catStyle = (c) => CATEGORY_STYLE[c] || CATEGORY_STYLE.Other;

// Hand-drawn avatar seeds a student can pick from (DiceBear "notionists", CC0)
export const AVATARS = ['Aneka', 'Felix', 'Jade', 'Milo', 'Nova', 'Zara', 'Leo', 'Iris', 'Sana', 'Riya', 'Kian', 'Maya', 'Ezra', 'Luna', 'Arlo', 'Noor'];
export const avatarFor = (u) => u?.avatar || u?.name || 'Looply';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const LEVELS = ['Beginner', 'Intermediate', 'Expert'];

export function timeAgo(iso) {
  const d = new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z'));
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString();
}
