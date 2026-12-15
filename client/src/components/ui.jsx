import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { createAvatar } from '@dicebear/core';
import { notionists } from '@dicebear/collection';
import {
  ArrowLeftRight, Repeat2, Star, X, Sparkles, Code2, PenTool, Clapperboard, Megaphone, BarChart3, Mic, Music2, Search,
  Handshake, GraduationCap, Flame, MessageCircle, BadgeCheck, Layers, Trophy, Inbox, Puzzle, Award, Clock, Hourglass,
  MessagesSquare, PenLine, LineChart, Languages, Zap, BookOpen, ShieldCheck, Users, CalendarCheck, Sprout,
} from 'lucide-react';

const L = {
  Sparkles, Code2, PenTool, Clapperboard, Megaphone, BarChart3, Mic, Music2, Search, Handshake, GraduationCap, Flame, MessageCircle,
  BadgeCheck, Layers, Star, Trophy, Inbox, Puzzle, Award, Clock, Hourglass, MessagesSquare, PenLine, LineChart, Languages, Zap,
  BookOpen, ShieldCheck, Users, CalendarCheck, Sprout, Repeat2, Award, PenLine, LineChart, Languages,
};
import { avatarFor, catStyle } from '../lib/api.js';

// ── icons ───────────────────────────────────────────────────
export const Icon = ({ name, size = 18, ...p }) => { const C = L[name] || L.Sparkles; return <C size={size} {...p} />; };

// Icons that have a glossy 3D counterpart
const OBJ = {
  Hourglass: 'hourglass_not_done', Clock: 'hourglass_not_done', Flame: 'fire', Trophy: 'trophy', Star: 'glowing_star',
  GraduationCap: 'books', BookOpen: 'books', BadgeCheck: 'star', Handshake: 'thumbs_up_medium', MessageCircle: 'speech_balloon',
  MessagesSquare: 'speech_balloon', Layers: 'gem_stone', Award: 'trophy', Search: 'magnifying_glass_tilted_left', Puzzle: 'puzzle_piece',
  Sprout: 'seedling', Inbox: 'calendar', CalendarCheck: 'calendar', Sparkles: 'sparkles', LineChart: 'chart_increasing',
};

/** Rounded tinted square holding an icon (3D object when available). */
export function IconTile({ name, size = 40, tint = 'var(--bg-2)', color = 'var(--ink)' }) {
  return <span className="icon-tile" style={{ width: size, height: size, background: tint, color }}><Icon name={name} size={size * 0.48} /></span>;
}

export function Logo({ tagline = false }) {
  return (
    <span className="logo">
      <img src="/logo.png" alt="Looply" className="logo-img" />
      {tagline && <small>{tagline}</small>}
    </span>
  );
}

// ── avatars (DiceBear "notionists", hand-drawn, CC0) ────────
const cache = new Map();
function avatarUri(seed) {
  if (!cache.has(seed)) cache.set(seed, createAvatar(notionists, { seed, backgroundColor: ['transparent'] }).toDataUri());
  return cache.get(seed);
}
export function Avatar({ user, size = 40 }) {
  const seed = avatarFor(user);
  const src = useMemo(() => avatarUri(seed), [seed]);
  return (
    <span className="avatar" style={{ '--h': user?.hue ?? 30, width: size, height: size }} title={user?.name}>
      <img src={src} alt="" draggable={false} />
    </span>
  );
}

export function CategoryIcon({ category, size = 40 }) {
  const s = catStyle(category);
  return <IconTile name={s.icon} size={size} tint={s.tint} color={s.color} />;
}

/** Soft fluffy cloud (SVG). */
export function Cloud({ width = 220, style, className = '' }) {
  return (
    <svg className={`cloud ${className}`} style={style} width={width} viewBox="0 0 220 110" aria-hidden>
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#e6f2ff" /></linearGradient></defs>
      <path fill="url(#cg)" d="M40 100c-20 0-34-14-34-30s14-28 30-28c3-20 20-34 40-34 15 0 28 8 35 20 6-4 13-6 20-6 21 0 37 16 38 36 16 2 28 15 28 31 0 6-2 11-4 11H40z" />
    </svg>
  );
}

/** Drifting clouds behind app pages. */
export function SkyDeco() {
  return (
    <div className="sky-deco" aria-hidden>
      <Cloud width={240} className="drift" style={{ top: 70, animationDuration: '110s', animationDelay: '-30s' }} />
      <Cloud width={170} className="drift" style={{ top: 190, animationDuration: '140s', animationDelay: '-90s', opacity: 0.7 }} />
      <Cloud width={300} className="drift" style={{ top: 290, animationDuration: '170s', animationDelay: '-60s', opacity: 0.5 }} />
    </div>
  );
}

export function SkillChip({ skill, kind = 'offer', onRemove, showLevel = true }) {
  return (
    <span className={`chip chip-${kind}`}>
      {skill.name}
      {showLevel && skill.level && <span className="lvl">{skill.level.slice(0, 3).toUpperCase()}</span>}
      {onRemove && <button className="chip-x" onClick={onRemove} aria-label={`Remove ${skill.name}`}><X size={13} /></button>}
    </span>
  );
}

export function ScoreRing({ score, size = 50 }) {
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }} title={`${score}% match`}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-2)" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={score >= 60 ? 'var(--brand)' : 'var(--ink-3)'} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <span style={{ fontSize: size * 0.28 }}>{score}</span>
    </div>
  );
}

export function SwapLine({ teach, learn, partnerName = 'They' }) {
  return (
    <div className="swap-line">
      <div className="side"><small>You teach</small><b>{teach || '—'}</b></div>
      <span className="arrow"><ArrowLeftRight size={14} /></span>
      <div className="side" style={{ textAlign: 'end' }}><small>{partnerName} teach{partnerName === 'They' ? '' : 'es'}</small><b>{learn || '—'}</b></div>
    </div>
  );
}

/**
 * Animated skill swap: A's skill travels to B over the top arc while
 * B's skill travels to A along the bottom arc — looping forever.
 */
export function SwapAnim({ a, b, aSkill, bSkill, small = false }) {
  const sz = small ? 46 : 58;
  return (
    <div dir="ltr" className={`swap-anim ${small ? 'small' : ''}`} aria-label={`${a?.name} teaches ${aSkill}, ${b?.name} teaches ${bSkill}`}>
      <div className="track" />
      <span className="pulse a" /><span className="pulse b" />
      <div className="side a"><Avatar user={a} size={sz} /><b>{a?.name?.split(' ')[0]}</b></div>
      <div className="side b"><Avatar user={b} size={sz} /><b>{b?.name?.split(' ')[0]}</b></div>
      <span className="token t1">{aSkill}</span>
      <span className="token t2">{bSkill}</span>
      <span className="hub"><Repeat2 size={18} /></span>
    </div>
  );
}

export function Stars({ value = 0, onChange, size = 15 }) {
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map(n => onChange ? (
        <button key={n} type="button" className={n <= value ? 'on' : ''} onClick={() => onChange(n)} aria-label={`${n} stars`}>
          <Star size={size + 12} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ) : (
        <Star key={n} size={size} fill={n <= Math.round(value) ? 'var(--star)' : 'none'} color={n <= Math.round(value) ? 'var(--star)' : 'var(--line-2)'} />
      ))}
    </span>
  );
}

export function Modal({ open, onClose, children, width }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  // Portal to <body> so animated (transformed) parents can't trap the fixed overlay
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={width ? { width: `min(${width}px, 100%)` } : undefined} role="dialog" aria-modal="true">{children}</div>
    </div>,
    document.body
  );
}

export function Empty({ title, children, action, icon = 'Search' }) {
  return (
    <div className="empty">
      <IconTile name={icon} size={46} />
      <span className="serif">{title}</span>
      <p style={{ margin: '0 0 16px' }}>{children}</p>
      {action}
    </div>
  );
}

export function Skeletons({ n = 6, h = 220 }) {
  return <div className="grid grid-3">{Array.from({ length: n }).map((_, i) => <div key={i} className="skeleton" style={{ height: h }} />)}</div>;
}
