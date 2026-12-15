import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Wand2, Check, Eye } from 'lucide-react';
import { api, DAYS, AVATARS } from '../lib/api.js';
import { useAuth, useToast } from '../lib/context.jsx';
import { Avatar } from '../components/ui.jsx';
import SkillPicker from '../components/SkillPicker.jsx';

export default function ProfileEdit() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const welcome = params.get('welcome');
  const [catalog, setCatalog] = useState([]);
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  useEffect(() => { api('/skills').then(setCatalog); }, []);
  useEffect(() => {
    if (user) setF({
      name: user.name, department: user.department, semester: user.semester, bio: user.bio,
      availability: user.availability, mode: user.mode, hue: user.hue, avatar: user.avatar, offers: user.offers, wants: user.wants,
    });
  }, [user]);
  if (!f) return null;

  const set = (k, v) => setF(prev => ({ ...prev, [k]: v }));
  const checks = [
    ['Bio written', f.bio.trim().length > 20],
    ['At least 1 skill to teach', f.offers.length > 0],
    ['At least 1 skill to learn', f.wants.length > 0],
    ['Availability set', f.availability.length > 0],
  ];
  const pct = Math.round((checks.filter(c => c[1]).length / checks.length) * 100);

  const suggest = async () => {
    setSuggesting(true);
    try {
      const r = await api('/ai/suggest-skills', { method: 'POST', body: { bio: f.bio } });
      const add = (list, items, lvl) => [...list, ...items.filter(s => !list.some(x => x.name === s.name)).map(s => ({ ...s, level: lvl }))];
      setF(prev => ({ ...prev, offers: add(prev.offers, r.offers, 'Intermediate'), wants: add(prev.wants, r.wants, 'Beginner') }));
      const n = r.offers.length + r.wants.length;
      toast(n ? `Added ${n} suggested skill${n > 1 ? 's' : ''} — review them below` : 'No clear skills found — try describing what you do', n ? 'ok' : 'error');
    } catch (e) { toast(e.message, 'error'); }
    setSuggesting(false);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const u = await api('/me', { method: 'PUT', body: f });
      setUser(u);
      toast('Profile saved');
      if (welcome) nav('/matches');
    } catch (err) { toast(err.message, 'error'); }
    setSaving(false);
  };

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{welcome ? 'Step 2 of 2' : 'Your profile'}</span>
          <h1 className="page-title" style={{ marginTop: 14 }}>{welcome ? <>Tell us what you <em>know</em></> : <>Edit <em>profile</em></>}</h1>
          <p className="muted">The more complete your profile, the better your matches. Skills you teach are your currency here.</p>
        </div>
        <Link to={`/u/${user.id}`} className="btn"><Eye size={16} /> Preview public profile</Link>
      </div>

      <form className="split" onSubmit={save}>
        <div className="stack" style={{ gap: 18 }}>
          <section className="card stack" style={{ gap: 16, padding: 24 }}>
            <h3>About you</h3>
            <div className="grid" style={{ gridTemplateColumns: '2fr 1.4fr 90px' }}>
              <label className="field"><span className="label">Name</span><input className="input" value={f.name} onChange={e => set('name', e.target.value)} required /></label>
              <label className="field"><span className="label">Department</span><input className="input" value={f.department} onChange={e => set('department', e.target.value)} /></label>
              <label className="field"><span className="label">Semester</span><input className="input" type="number" min={1} max={8} value={f.semester} onChange={e => set('semester', e.target.value)} /></label>
            </div>
            <label className="field">
              <span className="row between">
                <span className="label">Bio</span>
                <button type="button" className="btn btn-sm" onClick={suggest} disabled={suggesting || f.bio.trim().length < 10}>
                  {suggesting ? <span className="spinner" /> : <Wand2 size={14} />} Suggest skills from my bio
                </button>
              </span>
              <textarea className="textarea" rows={4} value={f.bio} maxLength={600} onChange={e => set('bio', e.target.value)}
                placeholder="e.g. I edit YouTube videos for my society and run their Instagram. I want to learn Python and get better at public speaking." />
              <span className="small faint">Tip: write what you do and what you want to learn — AI will pick out skills for you.</span>
            </label>
          </section>

          <section className="card stack" style={{ gap: 14, padding: 24 }}>
            <div><h3>Skills I can teach</h3><p className="small muted" style={{ margin: '4px 0 0' }}>Pick a level honestly — it improves match quality.</p></div>
            <SkillPicker catalog={catalog} value={f.offers} onChange={v => set('offers', v)} kind="offer" exclude={f.wants} />
          </section>

          <section className="card stack" style={{ gap: 14, padding: 24 }}>
            <div><h3>Skills I want to learn</h3><p className="small muted" style={{ margin: '4px 0 0' }}>Level = where you are now.</p></div>
            <SkillPicker catalog={catalog} value={f.wants} onChange={v => set('wants', v)} kind="want" exclude={f.offers} />
          </section>

          <section className="card stack" style={{ gap: 16, padding: 24 }}>
            <h3>Availability</h3>
            <div className="day-pick">
              {DAYS.map(d => (
                <button type="button" key={d} className={f.availability.includes(d) ? 'on' : ''}
                  onClick={() => set('availability', f.availability.includes(d) ? f.availability.filter(x => x !== d) : [...f.availability, d])}>{d}</button>
              ))}
            </div>
            <div className="field">
              <span className="label">I prefer to meet</span>
              <div className="seg" style={{ alignSelf: 'flex-start' }}>
                {['Online', 'On-campus', 'Both'].map(m => <button type="button" key={m} className={f.mode === m ? 'active' : ''} onClick={() => set('mode', m)}>{m}</button>)}
              </div>
            </div>
          </section>
        </div>

        <aside className="sticky stack" style={{ gap: 16 }}>
          <div className="card" style={{ padding: 24, textAlign: 'center' }}>
            <div style={{ display: 'grid', placeItems: 'center' }}><Avatar user={{ name: f.name, hue: f.hue, avatar: f.avatar, id: user.id }} size={96} /></div>
            <div style={{ fontWeight: 600, fontSize: 18, marginTop: 12 }}>{f.name || 'Your name'}</div>
            <div className="small muted">{f.department} · Sem {f.semester}</div>
            <label className="field" style={{ marginTop: 16, textAlign: 'left' }}>
              <span className="label">Choose your avatar</span>
              <div className="avatar-pick">
                {AVATARS.map(a => <button type="button" key={a} className={f.avatar === a ? 'on' : ''} onClick={() => set('avatar', a)} aria-label={a}><Avatar user={{ avatar: a, hue: f.hue }} size={44} /></button>)}
              </div>
              <span className="label" style={{ marginTop: 8 }}>Background colour</span>
              <input type="range" min={0} max={359} value={f.hue} onChange={e => set('hue', Number(e.target.value))}
                style={{ width: '100%', accentColor: `hsl(${f.hue} 70% 55%)` }} />
            </label>
          </div>
          <div className="card" style={{ padding: 24 }}>
            <div className="row between"><b>Profile strength</b><span className="mono">{pct}%</span></div>
            <div className="progress" style={{ margin: '12px 0 16px' }}><i style={{ width: `${pct}%`, background: pct === 100 ? 'linear-gradient(90deg,#3ddc97,#12a26b)' : undefined }} /></div>
            <div className="stack" style={{ gap: 8 }}>
              {checks.map(([l, ok]) => (
                <div key={l} className="row small" style={{ color: ok ? 'var(--ink)' : 'var(--ink-3)' }}>
                  <span style={{ width: 18, height: 18, borderRadius: 6, display: 'grid', placeItems: 'center', background: ok ? 'var(--blue)' : '#eef3fa', color: '#fff' }}>{ok && <Check size={12} strokeWidth={3} />}</span>{l}
                </div>
              ))}
            </div>
          </div>
          <button className="btn btn-ink btn-lg" disabled={saving}>{saving ? <span className="spinner" /> : welcome ? 'Save & see my matches' : 'Save changes'}</button>
        </aside>
      </form>
    </div>
  );
}
