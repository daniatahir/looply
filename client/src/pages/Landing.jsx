import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCheck, Award, Star } from 'lucide-react';
import { api } from '../lib/api.js';
import { useT } from '../lib/i18n.jsx';
import { Avatar, Cloud, IconTile, Logo, Stars, SwapAnim } from '../components/ui.jsx';

const AYESHA = { name: 'Ayesha Khan', avatar: 'Jade', hue: 330 };
const HAMZA = { name: 'Hamza Siddiqui', avatar: 'Felix', hue: 205 };

export default function Landing() {
  const { t } = useT();
  const [photo, setPhoto] = useState(true);
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [people, setPeople] = useState([]);

  useEffect(() => {
    api('/stats').then(setStats).catch(() => {});
    api('/reviews/recent').then(setReviews).catch(() => {});
    api('/featured').then(setPeople).catch(() => {});
  }, []);

  const FEATURES = [
    ['Sparkles', 'f.match', 'f.matchd', 'pastel-lav'],
    ['MessagesSquare', 'f.msg', 'f.msgd', 'pastel-aqua'],
    ['PenLine', 'f.studio', 'f.studiod', 'pastel-lemon'],
    ['Award', 'f.pass', 'f.passd', 'pastel-peach'],
    ['LineChart', 'f.ana', 'f.anad', 'pastel-mint'],
    ['Languages', 'f.lang', 'f.langd', 'pastel-pink'],
  ];

  return (
    <div>
      {/* ── HERO ── */}
      <section className="hero-sky">
        <Cloud width={300} className="drift" style={{ top: 120, animationDuration: '100s', animationDelay: '-30s' }} />
        <Cloud width={200} className="drift" style={{ top: 330, animationDuration: '80s', animationDelay: '-55s', opacity: 0.85 }} />
        <Cloud width={380} className="drift" style={{ top: 70, animationDuration: '140s', animationDelay: '-100s', opacity: 0.7 }} />
        <div className="container hero" style={{ position: 'relative' }}>
          <div style={{ animation: 'rise .5s var(--ease) both' }}>
            <span className="badge" style={{ background: 'rgba(255,255,255,.9)', padding: '5px 12px 5px 6px', fontSize: 12.5, color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' }}>
              <span className="avatar-stack">{people.slice(0, 3).map(p => <Avatar key={p.id} user={p} size={20} />)}</span>
              {t('hero.badge')}
            </span>
            <h1 className="display" style={{ marginTop: 22 }}>{t('hero.t1')} {t('hero.t2')} <em>{t('hero.t3')}</em></h1>
            <p className="lead">{t('hero.lead')}</p>
            <div className="row wrap">
              <Link to="/auth?mode=register" className="btn btn-ink btn-lg">{t('hero.cta')} <ArrowRight size={17} className="flip-rtl" /></Link>
              <Link to="/auth?mode=login" className="btn btn-lg">{t('hero.demo')}</Link>
            </div>
            <div className="row small faint" style={{ marginTop: 18, gap: 16 }}>
              <span className="row" style={{ gap: 6 }}><Check size={15} color="var(--ok)" /> {t('hero.note')}</span>
            </div>
          </div>

          {/* Real photo (client/public/hero.jpg) with live product cards on top.
              If the photo is missing we fall back to the product mock-up. */}
          {photo && (
            <div className="photo-wrap" style={{ animation: 'rise .6s var(--ease) both .1s' }}>
              <div className="hero-photo"><img src="/hero.jpg" alt="Students learning together" onError={() => setPhoto(false)} /></div>
              <div className="card float" style={{ insetInlineStart: -36, bottom: 36, width: 'min(380px, 88%)', padding: '12px 16px' }}>
                <div className="row between"><span className="badge badge-mutual">Perfect swap</span><span className="small faint">92% match</span></div>
                <SwapAnim a={AYESHA} b={HAMZA} aSkill="Graphic Design" bSkill="Python" small />
              </div>
              <div className="card float hide-sm" style={{ insetInlineEnd: -24, top: 28, width: 220, padding: 14 }}>
                <div className="row" style={{ gap: 10 }}>
                  <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--brand)', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><Award size={17} /></span>
                  <div><div className="tiny faint">Certificate earned</div><b className="small">Python Foundations</b></div>
                </div>
              </div>
            </div>
          )}
          {!photo && (
          <div className="mock" style={{ animation: 'rise .6s var(--ease) both .1s' }}>
            <div className="card" style={{ inset: '20px 0 auto 0', padding: 20, boxShadow: 'var(--shadow-lg)' }}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <div className="row" style={{ gap: 8 }}><span className="badge badge-mutual">Perfect swap</span><span className="small faint">92% match</span></div>
                <span className="small faint">Mon · Fri</span>
              </div>
              <SwapAnim a={AYESHA} b={HAMZA} aSkill="Graphic Design" bSkill="Python" />
              <div className="row between" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
                <span className="small muted">Both free Mon & Fri · Expert teachers</span>
                <span className="btn btn-ink btn-sm">Accept swap</span>
              </div>
            </div>

            <div className="card" style={{ width: 260, insetInlineStart: -10, top: 300, padding: 14, boxShadow: 'var(--shadow-lg)', animation: 'float 6s ease-in-out infinite' }}>
              <div className="row" style={{ gap: 8, marginBottom: 10 }}><Avatar user={HAMZA} size={26} /><b className="small">Hamza</b><span className="tiny faint">2m</span></div>
              <div className="small" style={{ background: 'var(--bg)', border: '1px solid var(--line)', padding: '8px 10px', borderRadius: '4px 12px 12px 12px' }}>Shared “pandas-cheatsheet.pdf” for Thursday 📎</div>
              <div className="tiny faint row" style={{ gap: 4, marginTop: 6, justifyContent: 'flex-end' }}><CheckCheck size={13} color="var(--blue)" /> Seen</div>
            </div>

            <div className="card hide-sm" style={{ width: 240, insetInlineEnd: -6, top: 330, padding: 16, boxShadow: 'var(--shadow-lg)', animation: 'float 7s ease-in-out infinite -2s' }}>
              <div className="row" style={{ gap: 10 }}>
                <span style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--brand)', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><Award size={18} /></span>
                <div><div className="tiny faint">Certificate earned</div><b className="small">Python Foundations</b></div>
              </div>
              <div className="progress" style={{ marginTop: 12 }}><i style={{ width: '100%', background: 'linear-gradient(90deg,#7cc0ff,#2e7bf6)' }} /></div>
              <div className="tiny faint" style={{ marginTop: 6 }}>8 of 8 sessions · ★ 5.0</div>
            </div>
          </div>
          )}
        </div>
      </section>

      {/* ── departments strip ── */}
      <section className="container" style={{ padding: '18px 0 8px', textAlign: 'center' }}>
        <p className="small faint" style={{ marginBottom: 16 }}>{t('land.built')}</p>
        <div className="logos">
          {['Computer Science', 'Software Engineering', 'Media Sciences', 'Data Science', 'BBA', 'Cyber Security', 'English'].map(d => <span key={d}>{d}</span>)}
        </div>
      </section>

      {/* ── stats ── */}
      {stats && (
        <section className="container" style={{ paddingTop: 48 }}>
          <div className="card grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', padding: 26, gap: 24 }}>
            {[[stats.students, 'stat.students', 'Users'], [stats.skills, 'stat.skills', 'BookOpen'], [stats.swaps, 'stat.swaps', 'Repeat2'], [stats.hours, 'stat.hours', 'Clock']].map(([n, k, img]) => (
              <div key={k} className="row" style={{ gap: 14 }}><IconTile name={img} size={46} tint="var(--brand-soft)" color="var(--brand-2)" /><div><div className="stat-big">{n}</div><div className="small muted" style={{ marginTop: 4 }}>{t(k)}</div></div></div>
            ))}
          </div>
        </section>
      )}

      {/* ── how it works ── */}
      <section className="container section" id="how">
        <span className="eyebrow">{t('land.how')}</span>
        <h2 className="section-title" style={{ margin: '10px 0 34px', maxWidth: 620 }}>{t('land.howTitle')}</h2>
        <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {[['land.s1', 'land.s1d', 'PenLine', 'pastel-aqua'], ['land.s2', 'land.s2d', 'Sparkles', 'pastel-lav'], ['land.s3', 'land.s3d', 'Award', 'pastel-mint']].map(([a, b, img, pc], i) => (
            <div key={a} className={`card card-hover feature feature-card ${pc}`}>
              <span className="small muted" style={{ fontWeight: 600 }}>Step 0{i + 1}</span>
              <h3 className="display" style={{ fontSize: 26, margin: '10px 0 8px' }}>{t(a)}</h3>
              <p className="muted small" style={{ margin: 0, maxWidth: 260 }}>{t(b)}</p>
              <div className="art" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}><IconTile name={img} size={64} tint="#fff" color="var(--brand-2)" /></div>
            </div>
          ))}
        </div>
      </section>

      {/* ── features ── */}
      <section className="container section" id="features" style={{ paddingTop: 0 }}>
        <span className="eyebrow">{t('nav.features')}</span>
        <h2 className="section-title" style={{ margin: '10px 0 34px', maxWidth: 620 }}>{t('land.featTitle')}</h2>
        <div className="grid grid-3 stagger">
          {FEATURES.map(([img, k, d, pc]) => (
            <div key={k} className={`card card-hover feature ${pc}`} style={{ border: 0, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <IconTile name={img} size={46} tint="#fff" color="var(--brand-2)" />
              <div><h3>{t(k)}</h3><p className="muted small" style={{ margin: 0 }}>{t(d)}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* ── stories ── */}
      {reviews.length > 0 && (
        <section id="stories" style={{ marginBottom: 72 }}>
          <div className="cloud-edge" />
          <div className="cloud-zone" style={{ padding: '20px 0 80px' }}>
          <Cloud width={240} className="drift" style={{ top: 40, animationDuration: '110s', animationDelay: '-50s' }} />
          <div className="container" style={{ position: 'relative' }}>
          <span className="eyebrow">{t('nav.stories')}</span>
          <h2 className="section-title" style={{ margin: '10px 0 44px' }}>{t('land.storiesTitle')}</h2>
          <div className="grid grid-3" style={{ gap: 28 }}>
            {reviews.slice(0, 3).map((r, i) => (
              <figure key={i} className="testi" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 14, transform: `rotate(${[-2, 1.5, -1][i]}deg)` }}>
                <Stars value={r.stars} />
                <blockquote className="quote" style={{ margin: 0 }}>“{r.review}”</blockquote>
                <figcaption className="row" style={{ marginTop: 'auto' }}>
                  <Avatar user={r} size={38} />
                  <div><b className="small">{r.name}</b><div className="tiny faint">{r.department} · learned {r.skill}</div></div>
                </figcaption>
              </figure>
            ))}
          </div>
          </div>
          </div>
        </section>
      )}

      {/* ── CTA ── */}
      <section className="container" style={{ paddingBottom: 72 }}>
        <div className="card" style={{ padding: 'clamp(28px, 5vw, 56px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap', overflow: 'hidden', border: 0, background: 'linear-gradient(160deg, #7dbcff, #c7e3ff)' }}>
          <Cloud width={240} style={{ position: 'absolute', insetInlineStart: -50, top: -20, opacity: 0.9 }} />
          <Cloud width={180} style={{ position: 'absolute', insetInlineEnd: 120, bottom: -40, opacity: 0.8 }} />
          <div style={{ maxWidth: 540, position: 'relative' }}>
            <h2 className="section-title">{t('land.ctaTitle')}</h2>
            <p style={{ margin: '12px 0 0', color: '#26344d' }}>{t('land.ctaText')}</p>
          </div>
          <div className="row">
            <span className="avatar-stack hide-sm">{people.slice(3, 8).map(p => <Avatar key={p.id} user={p} size={40} />)}</span>
            <Link to="/auth?mode=register" className="btn btn-ink btn-lg">{t('nav.start')} <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container row between wrap">
          <span className="row" style={{ gap: 12 }}><Logo /> <span>{t('tagline')}</span></span>
          <span>AIRICE ’26 Vibe Coding Challenge · Air University Karachi</span>
        </div>
      </footer>
    </div>
  );
}
