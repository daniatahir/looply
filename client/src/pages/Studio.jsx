import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eraser, Trash2, Download, Save, Plus, Check, MessageSquare, Calendar, Sparkles, ArrowLeft, Undo2 } from 'lucide-react';
import { api, timeAgo } from '../lib/api.js';
import { useAuth, useToast } from '../lib/context.jsx';
import { useT } from '../lib/i18n.jsx';
import { Avatar, Empty, SwapAnim } from '../components/ui.jsx';

const COLORS = ['#1b1a17', '#ff6a3d', '#2f6fed', '#1a8a5a', '#9a3fa0'];

/** Shared whiteboard: draw with pointer/touch, saved to the exchange as PNG. */
function Whiteboard({ exId, initial }) {
  const toast = useToast();
  const ref = useRef();
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(3);
  const [eraser, setEraser] = useState(false);
  const [dirty, setDirty] = useState(false);
  const history = useRef([]);
  const drawing = useRef(null);

  useEffect(() => {
    const c = ref.current, dpr = window.devicePixelRatio || 1;
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (initial) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, c.clientWidth, c.clientHeight); img.src = initial; }
  }, [initial]);

  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e) => {
    const ctx = ref.current.getContext('2d');
    history.current.push(ctx.getImageData(0, 0, ref.current.width, ref.current.height));
    if (history.current.length > 20) history.current.shift();
    ref.current.setPointerCapture(e.pointerId);
    drawing.current = pos(e);
  };
  const move = (e) => {
    if (!drawing.current) return;
    const ctx = ref.current.getContext('2d');
    const [x, y] = pos(e), [px, py] = drawing.current;
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color; ctx.lineWidth = eraser ? size * 6 : size;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
    drawing.current = [x, y]; setDirty(true);
  };
  const up = () => { drawing.current = null; };
  const undo = () => { const h = history.current.pop(); if (h) { ref.current.getContext('2d').putImageData(h, 0, 0); setDirty(true); } };
  const clear = () => { const c = ref.current; history.current.push(c.getContext('2d').getImageData(0, 0, c.width, c.height)); c.getContext('2d').clearRect(0, 0, c.width, c.height); setDirty(true); };
  const save = async () => {
    try { await api(`/exchanges/${exId}/whiteboard`, { method: 'PUT', body: { data: ref.current.toDataURL('image/png') } }); setDirty(false); toast('Whiteboard saved'); }
    catch (e) { toast(e.message, 'error'); }
  };
  const download = () => { const a = document.createElement('a'); a.href = ref.current.toDataURL('image/png'); a.download = `looply-whiteboard-${exId}.png`; a.click(); };

  return (
    <div className="stack">
      <div className="row between wrap">
        <div className="wb-tools">
          {COLORS.map(c => <button key={c} className={`swatch ${!eraser && color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => { setColor(c); setEraser(false); }} aria-label={`Colour ${c}`} />)}
          <select className="select" style={{ width: 92, height: 34 }} value={size} onChange={e => setSize(Number(e.target.value))} aria-label="Pen size">
            <option value={2}>Thin</option><option value={3}>Pen</option><option value={6}>Marker</option><option value={12}>Bold</option>
          </select>
          <button className={`btn btn-sm ${eraser ? 'btn-ink' : ''}`} onClick={() => setEraser(e => !e)}><Eraser size={14} /> Eraser</button>
          <button className="btn btn-sm btn-ghost" onClick={undo}><Undo2 size={14} /> Undo</button>
          <button className="btn btn-sm btn-ghost btn-danger" onClick={clear}><Trash2 size={14} /> Clear</button>
        </div>
        <div className="row">
          <button className="btn btn-sm" onClick={download}><Download size={14} /> PNG</button>
          <button className="btn btn-sm btn-accent" onClick={save} disabled={!dirty}><Save size={14} /> Save board</button>
        </div>
      </div>
      <div className="wb-wrap">
        <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} />
      </div>
      <span className="tiny faint">Sketch diagrams, code flows or layouts together during a session. Saved boards are visible to both partners.</span>
    </div>
  );
}

export default function Studio() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('board');
  const [task, setTask] = useState({ title: '', details: '', due: '', assignee: 'partner' });
  const [note, setNote] = useState({ title: '', body: '' });

  const load = () => api(`/exchanges/${id}/studio`).then(setD).catch(e => setErr(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line

  if (err) return <div className="container page"><Empty title="Studio not available." action={<Link to="/exchanges" className="btn">Back to exchanges</Link>}>{err}</Empty></div>;
  if (!d) return <div className="container page"><div className="skeleton" style={{ height: 480 }} /></div>;

  const ex = d.exchange;
  const first = ex.partner.name.split(' ')[0];
  const iAmA = ex.direction === 'outgoing';

  const logSession = async () => {
    try { await api(`/exchanges/${id}/session`, { method: 'POST' }); toast('Session logged 🔥'); load(); }
    catch (e) { toast(e.message, 'error'); }
  };
  const addTask = async (e) => {
    e.preventDefault();
    try { await api(`/exchanges/${id}/assignments`, { method: 'POST', body: task }); setTask({ title: '', details: '', due: '', assignee: 'partner' }); toast('Assignment added'); load(); }
    catch (er) { toast(er.message, 'error'); }
  };
  const toggleTask = async (a) => { await api(`/assignments/${a.id}`, { method: 'PATCH', body: { done: !a.done } }); load(); };
  const delTask = async (a) => { await api(`/assignments/${a.id}`, { method: 'DELETE' }); load(); };
  const addNote = async (e) => {
    e.preventDefault();
    try { await api(`/exchanges/${id}/notes`, { method: 'POST', body: note }); setNote({ title: '', body: '' }); toast('Note saved'); load(); }
    catch (er) { toast(er.message, 'error'); }
  };

  const tasksDone = d.assignments.filter(a => a.done).length;
  const TABS = [['board', t('studio.board')], ['tasks', `${t('studio.tasks')} · ${tasksDone}/${d.assignments.length}`], ['notes', `${t('studio.notes')} · ${d.notes.length}`], ['plan', t('studio.plan')]];

  return (
    <div className="container page">
      <Link to="/exchanges" className="small muted row" style={{ gap: 6, marginBottom: 14 }}><ArrowLeft size={14} /> {t('nav.swaps')}</Link>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 16, marginBottom: 22 }}>
        <div className="card">
          <div className="row between">
            <div><span className="eyebrow">{t('studio.title')}</span><h1 className="page-title" style={{ fontSize: 26, marginTop: 6 }}>{ex.iLearn.name} ⇄ {ex.iTeach.name}</h1></div>
            <span className={`badge badge-${ex.status}`}>{ex.status === 'accepted' ? 'active' : ex.status}</span>
          </div>
          <SwapAnim a={user} b={ex.partner} aSkill={ex.iTeach.name} bSkill={ex.iLearn.name} small />
        </div>
        <div className="card stack" style={{ justifyContent: 'space-between' }}>
          <div className="row between"><b>Progress</b><span className="mono small">{ex.sessionsDone}/8 sessions</span></div>
          <div className="progress"><i style={{ width: `${(ex.sessionsDone / 8) * 100}%`, background: 'var(--brand)' }} /></div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div><div className="stat-big" style={{ fontSize: 26 }}>{d.sessions.length}</div><div className="tiny faint">sessions logged</div></div>
            <div><div className="stat-big" style={{ fontSize: 26 }}>{tasksDone}/{d.assignments.length}</div><div className="tiny faint">assignments done</div></div>
            <div><div className="stat-big" style={{ fontSize: 26 }}>{d.notes.length}</div><div className="tiny faint">notes</div></div>
          </div>
          <div className="row wrap">
            {ex.status === 'accepted' && <button className="btn btn-ink btn-sm" onClick={logSession} disabled={ex.sessionsDone >= 8}><Calendar size={14} /> {t('btn.logSession')}</button>}
            <Link to={`/messages?ex=${ex.id}`} className="btn btn-sm"><MessageSquare size={14} /> {t('btn.message')} {first}</Link>
          </div>
        </div>
      </div>

      <div className="tabs-line">{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      {tab === 'board' && <Whiteboard exId={id} initial={d.whiteboard} />}

      {tab === 'tasks' && (
        <div className="split">
          <div className="stack">
            {d.assignments.length === 0 && <Empty icon="CalendarCheck" title="No assignments yet.">Set small tasks between sessions to keep momentum.</Empty>}
            {d.assignments.map(a => (
              <div key={a.id} className={`task ${a.done ? 'done' : ''}`}>
                <button className={`check ${a.done ? 'on' : ''}`} onClick={() => toggleTask(a)} aria-label="Toggle done">{a.done ? <Check size={13} strokeWidth={3} /> : null}</button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 14 }}>{a.title}</b>
                  {a.details && <div className="small muted">{a.details}</div>}
                  <div className="tiny faint" style={{ marginTop: 4 }}>For {a.assignee_id === user.id ? 'you' : first}{a.due ? ` · due ${a.due}` : ''} · set by {a.creator_id === user.id ? 'you' : first}</div>
                </div>
                {a.creator_id === user.id && <button className="btn btn-ghost btn-icon btn-sm" onClick={() => delTask(a)} aria-label="Delete"><Trash2 size={14} /></button>}
              </div>
            ))}
          </div>
          <form className="card stack sticky" onSubmit={addTask}>
            <b>New assignment</b>
            <input className="input" placeholder="e.g. Build a pivot table by region" value={task.title} onChange={e => setTask(x => ({ ...x, title: e.target.value }))} required />
            <textarea className="textarea" rows={3} placeholder="Details (optional)" value={task.details} onChange={e => setTask(x => ({ ...x, details: e.target.value }))} />
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <input className="input" type="date" value={task.due} onChange={e => setTask(x => ({ ...x, due: e.target.value }))} />
              <select className="select" value={task.assignee} onChange={e => setTask(x => ({ ...x, assignee: e.target.value }))}><option value="partner">For {first}</option><option value="me">For me</option></select>
            </div>
            <button className="btn btn-ink"><Plus size={15} /> Add assignment</button>
          </form>
        </div>
      )}

      {tab === 'notes' && (
        <div className="split">
          <div className="stack">
            {d.notes.length === 0 && <Empty icon="BookOpen" title="No session notes yet.">Write down what you covered so you both can revise later.</Empty>}
            {d.notes.map(n => (
              <div key={n.id}>
                <div className="row between small" style={{ marginBottom: 6 }}><b>{n.title || 'Untitled note'}</b><span className="faint">{n.author.split(' ')[0]} · {timeAgo(n.created_at)}</span></div>
                <div className="note">{n.body}</div>
              </div>
            ))}
          </div>
          <form className="card stack sticky" onSubmit={addNote}>
            <b>New session note</b>
            <input className="input" placeholder={`Session ${d.sessions.length + 1} — topic`} value={note.title} onChange={e => setNote(x => ({ ...x, title: e.target.value }))} />
            <textarea className="textarea" rows={7} placeholder="Key points, code snippets, links…" value={note.body} onChange={e => setNote(x => ({ ...x, body: e.target.value }))} required />
            <button className="btn btn-ink"><Save size={15} /> Save note</button>
          </form>
        </div>
      )}

      {tab === 'plan' && ex.plan && (
        <div className="card" style={{ maxWidth: 760 }}>
          <div className="row between" style={{ marginBottom: 6 }}>
            <b>4-week plan</b>{ex.planSource === 'ai' ? <span className="ai-tag"><Sparkles size={11} /> AI</span> : <span className="badge">Smart template</span>}
          </div>
          {ex.plan.weeks.map(w => (
            <div className="plan-week" key={w.week}>
              <div className="wk">W{w.week}</div>
              <div className="stack" style={{ gap: 3 }}>
                <b>{w.title}</b>
                <div className="small"><span className="faint">{iAmA ? 'You' : first} →</span> {w.a}</div>
                <div className="small"><span className="faint">{iAmA ? first : 'You'} →</span> {w.b}</div>
                {w.homework && <div className="small muted">Homework: {w.homework}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
