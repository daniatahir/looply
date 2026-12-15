import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth, useToast } from '../lib/context.jsx';
import { Avatar, Cloud, Logo, SwapAnim } from '../components/ui.jsx';
import { useT } from '../lib/i18n.jsx';

const DEMOS = [
  { name: 'Ayesha Khan', email: 'ayesha@au.edu.pk', hue: 330, avatar: 'Jade', note: 'Designer → wants Python' },
  { name: 'Hamza Siddiqui', email: 'hamza@au.edu.pk', hue: 205, avatar: 'Felix', note: 'Pythonista → wants Design' },
  { name: 'Sara Ahmed', email: 'sara@au.edu.pk', hue: 15, avatar: 'Zara', note: 'Video editor → wants Marketing' },
];
const DEPTS = ['BS Computer Science', 'BS Software Engineering', 'BS Data Science', 'BS Cyber Security', 'BS Media Sciences', 'BBA', 'BS English', 'BS Psychology', 'Other'];

export default function Auth() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'register' ? 'register' : 'login';
  const { login, register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', department: DEPTS[0], semester: 1 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        toast(`Welcome back, ${u.name.split(' ')[0]}`);
        nav('/discover');
      } else {
        await register(form);
        toast('Account created — now add your skills');
        nav('/profile?welcome=1');
      }
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  const quick = async (email) => {
    setBusy(true); setError('');
    try { const u = await login(email, 'demo1234'); toast(`Logged in as ${u.name}`); nav('/matches'); }
    catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <div className="auth-wrap">
      <div className="auth-art">
        <Cloud width={220} className="drift" style={{ top: 30, animationDuration: '70s', animationDelay: '-20s' }} />
        <Cloud width={160} className="drift" style={{ top: 260, animationDuration: '90s', animationDelay: '-50s', opacity: .8 }} />
        <Logo />
        <div>
          <div className="big">Every student is a <span className="tape white">teacher</span> for someone.</div>
          <p style={{ color: '#26344d', maxWidth: 400, marginTop: 14 }}>Swap an hour of what you’re great at for an hour of what you’re curious about.</p>
          <div style={{ background: '#fff', color: 'var(--ink)', borderRadius: 18, padding: '14px 18px', marginTop: 30, maxWidth: 440 }}>
            <SwapAnim a={{ name: 'Sara Ahmed', avatar: 'Zara', hue: 15 }} b={{ name: 'Bilal Raza', avatar: 'Milo', hue: 140 }} aSkill="Video Editing" bSkill="Marketing" small />
          </div>
        </div>
        <figure style={{ margin: 0, background: 'rgba(255,255,255,.7)', borderRadius: 16, padding: 18 }}>
          <blockquote style={{ margin: 0 }}>“I learned Python from a classmate in four weeks — and taught her Canva in return. No fees, just a good trade.”</blockquote>
          <figcaption className="row small muted" style={{ marginTop: 12 }}><Avatar user={{ name: 'Ayesha Khan', avatar: 'Jade', hue: 330 }} size={28} /> Ayesha · BS Computer Science</figcaption>
        </figure>
      </div>

      <div style={{ display: 'grid', placeItems: 'center', padding: '44px 20px 100px' }}>
        <div style={{ width: 'min(420px, 100%)', animation: 'rise .5s var(--ease) both' }} key={mode}>
          <h1 className="page-title">{mode === 'login' ? <>Welcome <em>back</em></> : <>Join <em>Looply</em></>}</h1>
          <p className="muted" style={{ margin: '10px 0 28px' }}>
            {mode === 'login' ? 'New here? ' : 'Already have an account? '}
            <button className="btn-link" style={{ border: 0, background: 'none', padding: 0, textDecoration: 'underline', fontWeight: 600 }}
              onClick={() => { setParams({ mode: mode === 'login' ? 'register' : 'login' }); setError(''); }}>
              {mode === 'login' ? 'Create an account' : 'Log in'}
            </button>
          </p>

          <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
            {mode === 'register' && (
              <>
                <label className="field"><span className="label">Full name</span><input className="input" value={form.name} onChange={set('name')} required placeholder="Ayesha Khan" /></label>
                <div className="grid" style={{ gridTemplateColumns: '1fr 110px' }}>
                  <label className="field"><span className="label">Department</span>
                    <select className="select" value={form.department} onChange={set('department')}>{DEPTS.map(d => <option key={d}>{d}</option>)}</select>
                  </label>
                  <label className="field"><span className="label">Semester</span>
                    <select className="select" value={form.semester} onChange={set('semester')}>{[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s}>{s}</option>)}</select>
                  </label>
                </div>
              </>
            )}
            <label className="field"><span className="label">University email</span><input className="input" type="email" value={form.email} onChange={set('email')} required placeholder="you@au.edu.pk" autoComplete="email" /></label>
            <label className="field"><span className="label">Password</span><input className="input" type="password" value={form.password} onChange={set('password')} required minLength={6} placeholder="At least 6 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
            {error && <div className="form-error">{error}</div>}
            <button className="btn btn-ink btn-lg" disabled={busy}>{busy ? <span className="spinner" /> : <>{mode === 'login' ? 'Log in' : 'Create account'} <ArrowRight size={17} /></>}</button>
          </form>

          {mode === 'login' && (
            <div style={{ marginTop: 32 }}>
              <span className="eyebrow plain" style={{ fontWeight: 700 }}>One-click demo accounts</span>
              <div className="stack" style={{ gap: 8, marginTop: 12 }}>
                {DEMOS.map(d => (
                  <button key={d.email} className="demo-acc" onClick={() => quick(d.email)} disabled={busy}>
                    <Avatar user={d} size={38} />
                    <div style={{ flex: 1 }}><b style={{ fontSize: 14 }}>{d.name}</b><div className="small faint">{d.note}</div></div>
                    <ArrowRight size={16} />
                  </button>
                ))}
              </div>
              <p className="small faint" style={{ marginTop: 10 }}>All demo accounts use the password <span className="kbd">demo1234</span></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
