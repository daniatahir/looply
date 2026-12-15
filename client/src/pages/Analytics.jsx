import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Play, X, Clock, Flame, Trophy, MessageSquare, BadgeCheck, GraduationCap, BookOpen, Star } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/context.jsx';
import { useT } from '../lib/i18n.jsx';
import { Avatar, Empty, IconTile } from '../components/ui.jsx';

/** "Skill Wrapped" — a story-style recap of your year on Looply. */
function Wrapped({ w, user, onClose }) {
  const slides = [
    { bg: 'linear-gradient(160deg,#1b1a17,#3a2a22)', body: <><div className="tiny" style={{ opacity: .7, letterSpacing: '.14em', textTransform: 'uppercase' }}>Looply · 2026</div><h2 style={{ marginTop: 14 }}>{w.name}, here’s your<br /><span style={{ color: '#ff6a3d' }}>Skill Wrapped.</span></h2><p style={{ opacity: .7 }}>A year of teaching, learning and swapping.</p></> },
    { bg: 'linear-gradient(160deg,#ff6a3d,#c2412a)', body: <><p style={{ opacity: .85 }}>You spent</p><div className="big">{w.minutes.toLocaleString()}</div><h2>minutes learning with classmates.</h2><p style={{ opacity: .85 }}>That’s {w.sessions} sessions — and zero rupees.</p></> },
    { bg: 'linear-gradient(160deg,#2f6fed,#1d3f99)', body: <><p style={{ opacity: .85 }}>Your top skill this year</p><h2 style={{ fontSize: 40 }}>{w.topSkill || 'Getting started'}</h2>{w.topDay && <p style={{ opacity: .85 }}>Most of your sessions happened on a <b>{w.topDay}</b>.</p>}</> },
    { bg: 'linear-gradient(160deg,#1a8a5a,#0f5a3a)', body: <><p style={{ opacity: .85 }}>Your favourite swap partner</p><h2 style={{ fontSize: 38 }}>{w.topPartner || '—'}</h2><p style={{ opacity: .85 }}>You learned from {w.partners} {w.partners === 1 ? 'person' : 'people'} in total.</p></> },
    { bg: 'linear-gradient(160deg,#6a4fd1,#3c2a8a)', body: <><p style={{ opacity: .85 }}>You taught</p><h2>{w.taught.join(', ') || '—'}</h2><p style={{ opacity: .85, marginTop: 18 }}>and learned</p><h2>{w.learned.join(', ') || 'your first skill soon'}</h2></> },
    { bg: 'linear-gradient(160deg,#1b1a17,#2b2925)', body: <><p style={{ opacity: .7 }}>You’re in the</p><div className="big" style={{ color: '#ff6a3d' }}>Top {w.percentile}%</div><h2>of swappers on campus.</h2>{w.rating.count > 0 && <p style={{ opacity: .7 }}>Rated ★ {w.rating.avg} by your partners.</p>}<p style={{ opacity: .5, marginTop: 30 }} className="small">Learn. Teach. Repeat. — Looply</p></> },
  ];
  const [i, setI] = useState(0);
  const [p, setP] = useState(0);
  const timer = useRef();
  useEffect(() => {
    setP(0);
    const start = Date.now();
    timer.current = setInterval(() => {
      const v = (Date.now() - start) / 4500;
      if (v >= 1) { clearInterval(timer.current); setI(x => (x < slides.length - 1 ? x + 1 : x)); }
      setP(Math.min(1, v));
    }, 50);
    return () => clearInterval(timer.current);
  }, [i]); // eslint-disable-line
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  return createPortal(
    <div className="wrapped" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="story" style={{ background: slides[i].bg }} dir="ltr">
        <div className="bars-top">{slides.map((_, k) => <i key={k}><b style={{ width: `${k < i ? 100 : k === i ? p * 100 : 0}%` }} /></i>)}</div>
        <button onClick={onClose} style={{ position: 'absolute', top: 26, right: 14, background: 'none', border: 0, color: '#fff', zIndex: 3 }} aria-label="Close"><X size={20} /></button>
        <div style={{ position: 'absolute', top: 30, left: 18, zIndex: 2 }} className="row small"><Avatar user={user} size={28} /> <span style={{ opacity: .8 }}>{user.name}</span></div>
        <div className="slide-in" key={i}>{slides[i].body}</div>
        <button className="tap" style={{ left: 0 }} onClick={() => setI(x => Math.max(0, x - 1))} aria-label="Previous" />
        <button className="tap" style={{ right: 0 }} onClick={() => setI(x => Math.min(slides.length - 1, x + 1))} aria-label="Next" />
      </div>
    </div>,
    document.body
  );
}

export default function Analytics() {
  const { user } = useAuth();
  const { t } = useT();
  const [d, setD] = useState(null);
  const [wrapped, setWrapped] = useState(false);
  useEffect(() => { api('/analytics').then(setD); }, []);
  if (!d) return <div className="container page"><div className="skeleton" style={{ height: 400 }} /></div>;

  const T = d.totals;
  const max = Math.max(1, ...d.weekly.map(w => w.count));
  const TILES = [
    ['Clock', T.hours, 'Hours learning', 'var(--brand-soft)', 'var(--brand-2)'],
    ['Flame', T.sessions, 'Sessions logged', 'var(--t-clay)', '#c2622d'],
    ['Trophy', T.completed, 'Swaps completed', 'var(--ok-soft)', 'var(--ok)'],
    ['GraduationCap', T.learned, 'Skills learned', 'var(--t-sky)', '#2f6fed'],
    ['BookOpen', T.taught, 'Skills taught', 'var(--t-lilac)', '#6a4fd1'],
    ['BadgeCheck', T.endorsements, 'Endorsements', 'var(--t-sage)', '#2f8a5b'],
  ];

  return (
    <div className="container page">
      <div className="page-head">
        <div><span className="eyebrow">{t('ana.sub')}</span><h1 className="page-title" style={{ marginTop: 8 }}>{t('ana.title')}</h1></div>
        <button className="btn btn-accent btn-lg" onClick={() => setWrapped(true)}><Play size={16} fill="#fff" /> {t('ana.wrapped')}</button>
      </div>

      <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', marginBottom: 18 }}>
        {TILES.map(([icon, n, l, tint, color]) => (
          <div key={l} className="card stat-tile"><IconTile name={icon} size={34} tint={tint} color={color} /><div className="n">{n}</div><div className="l">{l}</div></div>
        ))}
      </div>

      <div className="split">
        <div className="stack" style={{ gap: 18 }}>
          <div className="card">
            <div className="row between"><b>Sessions per week</b><span className="small faint">Last 8 weeks</span></div>
            <div className="bars">
              {d.weekly.map((w, i) => (
                <div className="bar" key={i} title={`${w.count} sessions`}>
                  <span className="tiny" style={{ color: 'var(--ink)', fontWeight: 600 }}>{w.count || ''}</span>
                  <i style={{ height: `${(w.count / max) * 82}%` }} />
                  <span>{w.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <b>Learning progress</b>
            {d.exchanges.length === 0 ? <p className="small muted">No active swaps yet. <Link to="/matches" style={{ textDecoration: 'underline' }}>Find a match</Link>.</p> : (
              <div className="stack" style={{ marginTop: 14, gap: 16 }}>
                {d.exchanges.map(x => (
                  <div key={x.id} className="row" style={{ alignItems: 'flex-start' }}>
                    <Avatar user={x.partner} size={36} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row between small"><b>{x.iLearn.name} <span className="faint" style={{ fontWeight: 400 }}>with {x.partner.name.split(' ')[0]}</span></b><span className={`badge badge-${x.status}`}>{x.status === 'accepted' ? 'active' : x.status}</span></div>
                      <div className="row small" style={{ gap: 8, marginTop: 6 }}>
                        <div className="progress" style={{ flex: 1 }}><i style={{ width: `${Math.min(100, (x.sessions / 8) * 100)}%`, background: x.status === 'completed' ? 'var(--ok)' : 'var(--brand)' }} /></div>
                        <span className="mono tiny faint">{x.sessions}/8</span>
                      </div>
                      <div className="tiny faint" style={{ marginTop: 4 }}>Assignments {x.assignments.done}/{x.assignments.total} · You teach {x.iTeach.name}</div>
                    </div>
                    <Link to={`/studio/${x.id}`} className="btn btn-sm btn-ghost">Studio</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="stack sticky" style={{ gap: 16 }}>
          <div className="card card-ink" style={{ overflow: 'hidden' }}>
            <div className="tiny" style={{ opacity: .6, letterSpacing: '.12em', textTransform: 'uppercase' }}>Skill Wrapped</div>
            <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.03em', margin: '8px 0' }}>{d.wrapped.minutes.toLocaleString()} minutes of peer learning</div>
            <p className="muted small" style={{ margin: '0 0 14px' }}>Top skill: <b style={{ color: '#fff' }}>{d.wrapped.topSkill || '—'}</b> · Top {d.wrapped.percentile}% of swappers</p>
            <button className="btn btn-accent btn-sm" onClick={() => setWrapped(true)}><Play size={13} fill="#fff" /> Play</button>
          </div>
          <div className="card stack" style={{ gap: 10 }}>
            <b>Skills</b>
            <div className="small faint">Learned</div>
            <div className="skill-row">{d.skills.learned.length ? d.skills.learned.map(s => <span key={s} className="chip chip-offer">{s}</span>) : <span className="small faint">—</span>}</div>
            <div className="small faint">Teaching</div>
            <div className="skill-row">{d.skills.taught.map(s => <span key={s} className="chip">{s}</span>)}</div>
          </div>
          <div className="card row between">
            <span className="row small"><MessageSquare size={15} /> {T.messages} messages sent</span>
            <span className="row small"><Star size={15} color="var(--star)" fill="var(--star)" /> {T.rating.count ? T.rating.avg : '—'}</span>
          </div>
        </aside>
      </div>

      {wrapped && <Wrapped w={d.wrapped} user={user} onClose={() => setWrapped(false)} />}
    </div>
  );
}
