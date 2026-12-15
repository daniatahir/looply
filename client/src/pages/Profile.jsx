import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, CalendarDays, MapPin, Star, Trophy, CheckCircle2, ArrowRight, Pencil, GraduationCap } from 'lucide-react';
import { api, DAYS, timeAgo } from '../lib/api.js';
import { useAuth } from '../lib/context.jsx';
import { Avatar, CategoryIcon, Empty, ScoreRing, Stars, SwapLine } from '../components/ui.jsx';
import RequestModal from '../components/RequestModal.jsx';

export default function Profile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [u, setU] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => { setU(null); api(`/users/${id}`).then(setU).catch(e => setErr(e.message)); }, [id, me]);

  if (err) return <div className="container page"><Empty title="Student not found." action={<Link className="btn" to="/discover">Back to marketplace</Link>}>{err}</Empty></div>;
  if (!u) return <div className="container page"><div className="skeleton" style={{ height: 220 }} /></div>;

  const isMe = me.id === u.id;
  const first = u.name.split(' ')[0];
  const m = u.match;
  const wanted = new Set(me.wants.map(s => s.id));

  return (
    <div className="container page">
      <section className="card profile-hero" style={{ padding: 'clamp(20px, 4vw, 32px)' }}>
        <Avatar user={u} size={104} />
        <div>
          <h1 className="page-title" style={{ fontSize: 'clamp(28px, 4vw, 40px)' }}>{u.name}</h1>
          <div className="row wrap muted small" style={{ gap: 16, marginTop: 10 }}>
            <span className="row" style={{ gap: 6 }}><GraduationCap size={14} /> {u.department || 'Student'} · Semester {u.semester}</span>
            <span className="row" style={{ gap: 6 }}><MapPin size={14} /> {u.mode === 'Both' ? 'Online or on-campus' : u.mode}</span>
            <span className="row" style={{ gap: 6 }}><Star size={14} /> {u.rating.count ? `${u.rating.avg} (${u.rating.count})` : 'No ratings yet'}</span>
            <span className="row" style={{ gap: 6 }}><Trophy size={14} /> {u.swaps} completed swap{u.swaps === 1 ? '' : 's'}</span>
          </div>
          {u.bio && <p style={{ maxWidth: 640, margin: '16px 0 0', fontSize: 16 }}>{u.bio}</p>}
        </div>
        <div className="stack" style={{ alignItems: 'stretch' }}>
          <Link to={`/passport/${u.id}`} className="btn"><Award size={15} /> Skill Passport</Link>
          {isMe ? <Link to="/profile" className="btn btn-ink"><Pencil size={15} /> Edit profile</Link>
            : <button className="btn btn-accent" onClick={() => setOpen(true)}>Propose swap <ArrowRight size={16} /></button>}
        </div>
      </section>

      <div className="split" style={{ marginTop: 24 }}>
        <div className="stack" style={{ gap: 24 }}>
          <section>
            <h3 style={{ marginBottom: 14 }}>Teaches <span className="faint mono small">{u.offers.length}</span></h3>
            <div className="grid grid-4">
              {u.offers.map(s => (
                <div key={s.id} className="card row" style={{ padding: 14 }}>
                  <CategoryIcon category={s.category} size={40} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <b style={{ fontSize: 14 }}>{s.name}</b>
                    <div className="small faint">{s.level}{!isMe && wanted.has(s.id) && <span style={{ color: 'var(--ok)', fontWeight: 600 }}> · you want this</span>}</div>
                  </div>
                </div>
              ))}
              {!u.offers.length && <span className="faint small">No skills listed yet.</span>}
            </div>
          </section>
          <section>
            <h3 style={{ marginBottom: 14 }}>Wants to learn <span className="faint mono small">{u.wants.length}</span></h3>
            <div className="skill-row">{u.wants.map(s => <span key={s.id} className="chip chip-want">{s.name} <span className="lvl">NOW: {s.level.slice(0, 3).toUpperCase()}</span></span>)}</div>
          </section>
          <section>
            <h3 style={{ marginBottom: 14 }}>Reviews <span className="faint mono small">{u.reviews.length}</span></h3>
            {u.reviews.length === 0 ? <p className="faint small">No reviews yet — be {isMe ? 'patient' : `${first}’s first swap partner`}!</p> : (
              <div className="stack">
                {u.reviews.map((r, i) => (
                  <div key={i} className="card row" style={{ alignItems: 'flex-start', padding: 16 }}>
                    <Avatar user={{ name: r.name, hue: r.hue, avatar: r.avatar, id: r.raterId }} size={40} />
                    <div style={{ flex: 1 }}>
                      <div className="row between"><Link to={`/u/${r.raterId}`} style={{ fontWeight: 600, fontSize: 14 }}>{r.name}</Link><span className="small faint">{timeAgo(r.created_at)}</span></div>
                      <Stars value={r.stars} size={12} />
                      {r.review && <p className="small" style={{ margin: '6px 0 0' }}>{r.review}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="sticky stack" style={{ gap: 16 }}>
          {!isMe && (
            <div className="card stack" style={{ gap: 14, padding: 22 }}>
              <div className="row between"><b>Match with you</b>{m ? <ScoreRing score={m.score} size={56} /> : <span className="badge">No overlap</span>}</div>
              {m?.type === 'mutual' && <SwapLine teach={m.iTeach[0].name} learn={m.theyTeach[0].name} partnerName={first} />}
              {m ? m.reasons.map(r => <div key={r} className="reason"><CheckCircle2 size={14} />{r}</div>)
                : <p className="small muted" style={{ margin: 0 }}>You don’t share skills yet — you can still propose a swap with anything {first} teaches.</p>}
            </div>
          )}
          <div className="card" style={{ padding: 22 }}>
            <b className="row" style={{ gap: 8 }}><CalendarDays size={16} /> Availability</b>
            <div className="day-pick" style={{ marginTop: 14 }}>
              {DAYS.map(d => {
                const on = u.availability.includes(d), both = on && me.availability.includes(d) && !isMe;
                return <button key={d} type="button" className={on ? 'on' : ''} style={{ cursor: 'default', ...(both ? { background: 'var(--brand)', color: '#fff', borderColor: 'transparent' } : {}) }}>{d}</button>;
              })}
            </div>
            {!isMe && <p className="small faint" style={{ margin: '10px 0 0' }}>Orange = days you’re both free</p>}
          </div>
        </aside>
      </div>

      {!isMe && <RequestModal open={open} partner={u} onClose={() => setOpen(false)} defaultTeach={m?.iTeach?.[0]?.id} defaultLearn={m?.theyTeach?.[0]?.id} />}
    </div>
  );
}
