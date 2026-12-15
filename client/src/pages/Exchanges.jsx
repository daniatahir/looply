import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, X, Clock, Inbox, Send, Flame, Trophy, Star, ChevronDown, Plus, RefreshCw, Sparkles, Undo2 } from 'lucide-react';
import { api, timeAgo } from '../lib/api.js';
import { useAuth, useToast } from '../lib/context.jsx';
import { Avatar, Empty, IconTile, Modal, Skeletons, Stars, SwapLine, SwapAnim } from '../components/ui.jsx';
import { useT } from '../lib/i18n.jsx';
import { MessageSquare, PenLine, Award } from 'lucide-react';

const TABS = [
  ['pending', 'Pending', e => e.status === 'pending'],
  ['active', 'Active', e => e.status === 'accepted'],
  ['completed', 'Completed', e => e.status === 'completed'],
  ['closed', 'Declined & cancelled', e => e.status === 'rejected' || e.status === 'cancelled'],
];
const TOTAL_SESSIONS = 8;

function Plan({ ex, onRegenerate, busy }) {
  if (!ex.plan) return null;
  const me = 'You', them = ex.partner.name.split(' ')[0];
  // plan.a is always the requester's teaching; map to "you / them"
  const iAmA = ex.direction === 'outgoing';
  return (
    <div style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 14, padding: '4px 16px 16px', marginTop: 4 }}>
      <div className="row between" style={{ padding: '12px 0 4px' }}>
        <span className="row" style={{ gap: 8 }}><b>4-week learning plan</b>{ex.planSource === 'ai' ? <span className="ai-tag"><Sparkles size={10} /> AI</span> : <span className="badge">Smart template</span>}</span>
        <button className="btn btn-sm btn-ghost" onClick={onRegenerate} disabled={busy}>{busy ? <span className="spinner" /> : <RefreshCw size={13} />} Regenerate</button>
      </div>
      {ex.plan.weeks.map(w => (
        <div className="plan-week" key={w.week}>
          <div className="wk">W{w.week}</div>
          <div className="stack" style={{ gap: 4 }}>
            <b>{w.title}</b>
            <div className="small"><span className="faint mono">{iAmA ? me : them} →</span> {w.a}</div>
            <div className="small"><span className="faint mono">{iAmA ? them : me} →</span> {w.b}</div>
            {w.homework && <div className="small muted">✎ {w.homework}</div>}
          </div>
        </div>
      ))}
      {ex.plan.tips?.length > 0 && (
        <div className="stack" style={{ gap: 4, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          {ex.plan.tips.map(t => <div key={t} className="small muted">💡 {t}</div>)}
        </div>
      )}
    </div>
  );
}

function ExchangeCard({ ex, onAction, onRate }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const first = ex.partner.name.split(' ')[0];
  const run = async (action) => { setBusy(action); await onAction(ex, action); setBusy(''); };
  const pct = Math.round((ex.sessionsDone / TOTAL_SESSIONS) * 100);

  return (
    <article className="card stack" style={{ gap: 14 }}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <Avatar user={ex.partner} size={44} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/u/${ex.partner.id}`} style={{ fontWeight: 600 }}>{ex.partner.name}</Link>
          <div className="small faint row" style={{ gap: 6 }}>
            {ex.status === 'pending' ? (ex.direction === 'incoming' ? <><Inbox size={12} /> Sent you a request</> : <><Send size={12} /> You sent a request</>) : <><Clock size={12} /> Updated {timeAgo(ex.updatedAt)}</>}
            {ex.status === 'pending' && <> · {timeAgo(ex.createdAt)}</>}
          </div>
        </div>
        <span className={`badge badge-${ex.status}`}><span className="dot" />{ex.status === 'accepted' ? 'active' : ex.status}</span>
      </div>

      <SwapLine teach={ex.iTeach.name} learn={ex.iLearn.name} partnerName={first} />

      {ex.message && ex.status === 'pending' && (
        <p className="small" style={{ margin: 0, padding: '10px 12px', background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: '4px 12px 12px 12px' }}>“{ex.message}”</p>
      )}

      {ex.status === 'accepted' && (
        <div>
          <div className="row between small" style={{ marginBottom: 6 }}>
            <span className="muted">Sessions completed</span><span className="mono">{ex.sessionsDone}/{TOTAL_SESSIONS}</span>
          </div>
          <div className="progress"><i style={{ width: `${pct}%` }} /></div>
        </div>
      )}

      {ex.status === 'completed' && (
        <div className="stack" style={{ gap: 8 }}>
          {ex.theirRating && <div className="small"><Stars value={ex.theirRating.stars} size={13} /> <span className="muted">{first}: “{ex.theirRating.review || 'No comment'}”</span></div>}
          {ex.myRating && <div className="small"><Stars value={ex.myRating.stars} size={13} /> <span className="muted">You: “{ex.myRating.review || 'No comment'}”</span></div>}
        </div>
      )}

      <div className="row wrap" style={{ gap: 8 }}>
        {ex.status === 'pending' && ex.direction === 'incoming' && <>
          <button className="btn btn-accent btn-sm" onClick={() => run('accept')} disabled={!!busy}>{busy === 'accept' ? <span className="spinner" /> : <Check size={14} />} Accept</button>
          <button className="btn btn-sm btn-danger" onClick={() => run('reject')} disabled={!!busy}><X size={14} /> Decline</button>
        </>}
        {ex.status === 'pending' && ex.direction === 'outgoing' && (
          <button className="btn btn-sm btn-danger" onClick={() => run('cancel')} disabled={!!busy}><Undo2 size={14} /> Withdraw request</button>
        )}
        {ex.status === 'accepted' && <>
          <Link to={`/studio/${ex.id}`} className="btn btn-ink btn-sm"><PenLine size={14} /> Open studio</Link>
          <button className="btn btn-sm" onClick={() => run('session')} disabled={!!busy || ex.sessionsDone >= TOTAL_SESSIONS}><Plus size={14} /> Log session</button>
          <Link to={`/messages?ex=${ex.id}`} className="btn btn-sm"><MessageSquare size={14} /> Message</Link>
          <button className="btn btn-sm btn-ghost" onClick={() => setOpen(o => !o)}>Plan <ChevronDown size={14} /></button>
          <button className="btn btn-sm btn-ghost" onClick={() => run('complete')} disabled={!!busy}><Trophy size={14} /> Mark completed</button>
        </>}
        {ex.status === 'completed' && <>
          {!ex.myRating && <button className="btn btn-accent btn-sm" onClick={() => onRate(ex)}><Star size={14} /> Rate {first}</button>}
          <Link to={`/passport/${user.id}`} className="btn btn-sm"><Award size={14} /> Certificate</Link>
          <Link to={`/studio/${ex.id}`} className="btn btn-sm btn-ghost"><PenLine size={14} /> Studio</Link>
        </>}
        {ex.status === 'pending' && <Link to={`/messages?ex=${ex.id}`} className="btn btn-sm btn-ghost"><MessageSquare size={14} /> Message</Link>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} width={680}>
        <div className="row between" style={{ marginBottom: 6 }}>
          <span className="eyebrow">Swap with {ex.partner.name}</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setOpen(false)} aria-label="Close"><X size={16} /></button>
        </div>
        <h2 style={{ marginBottom: 16 }}>Learn <em>{ex.iLearn.name}</em>, teach <em>{ex.iTeach.name}</em>.</h2>
        <Plan ex={ex} busy={busy === 'plan'} onRegenerate={() => run('plan')} />
      </Modal>
    </article>
  );
}

export default function Exchanges() {
  const { refreshInbox, user } = useAuth();
  const { t } = useT();
  const [celebrate, setCelebrate] = useState(null);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'pending';
  const [list, setList] = useState(null);
  const [rating, setRating] = useState(null);
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState('');

  const load = () => api('/exchanges').then(setList);
  useEffect(() => { load(); }, []);

  const MESSAGES = {
    accept: 'Swap accepted — your learning plan is ready 🎉', reject: 'Request declined', cancel: 'Request withdrawn',
    session: 'Session logged — keep the streak going 🔥', complete: 'Exchange completed! Don’t forget to rate', plan: 'New learning plan generated',
  };

  const onAction = async (ex, action) => {
    try {
      const updated = await api(`/exchanges/${ex.id}/${action}`, { method: 'POST' });
      setList(l => l.map(e => (e.id === ex.id ? updated : e)));
      toast(MESSAGES[action]);
      refreshInbox();
      if (action === 'accept') { setParams({ tab: 'active' }); setCelebrate(updated); }
      if (action === 'complete') { setParams({ tab: 'completed' }); setRating(updated); setStars(5); setReview(''); }
    } catch (e) { toast(e.message, 'error'); }
  };

  const submitRating = async () => {
    try {
      const updated = await api(`/exchanges/${rating.id}/rate`, { method: 'POST', body: { stars, review } });
      setList(l => l.map(e => (e.id === rating.id ? updated : e)));
      toast('Thanks for the feedback!');
      setRating(null);
    } catch (e) { toast(e.message, 'error'); }
  };

  const counts = Object.fromEntries(TABS.map(([k, , f]) => [k, list?.filter(f).length || 0]));
  const current = (list || []).filter(TABS.find(t => t[0] === tab)[2]);
  const incoming = current.filter(e => e.direction === 'incoming');
  const outgoing = current.filter(e => e.direction === 'outgoing');
  const sessions = (list || []).reduce((s, e) => s + e.sessionsDone, 0);
  const given = (list || []).filter(e => e.theirRating);
  const avg = given.length ? (given.reduce((s, e) => s + e.theirRating.stars, 0) / given.length).toFixed(1) : '—';

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{t('swaps.eyebrow')}</span>
          <h1 className="page-title" style={{ marginTop: 8 }}>{t('swaps.title')}</h1>
        </div>
        <Link to="/matches" className="btn btn-ink"><Sparkles size={15} /> Find new matches</Link>
      </div>

      <div className="grid grid-4 stagger" style={{ marginBottom: 36 }}>
        <div className="card stat-tile"><IconTile name="Hourglass" size={34} tint="var(--warn-soft)" color="var(--warn)" /><div className="n">{counts.pending}</div><div className="l">{t('swaps.pending')}</div></div>
        <div className="card stat-tile"><IconTile name="Flame" size={34} tint="var(--brand-soft)" color="var(--brand-2)" /><div className="n">{counts.active}</div><div className="l">{t('swaps.active')}</div></div>
        <div className="card stat-tile"><IconTile name="Trophy" size={34} tint="var(--ok-soft)" color="var(--ok)" /><div className="n">{counts.completed}</div><div className="l">{t('swaps.completed')} · {sessions} sessions</div></div>
        <div className="card stat-tile"><IconTile name="Star" size={34} tint="var(--t-sand)" color="#a7731b" /><div className="n">{avg}</div><div className="l">Avg rating received</div></div>
      </div>

      <div className="tabs-line">
        {TABS.map(([k, l]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setParams({ tab: k })}>{t('swaps.' + k)} <span className="count">{counts[k]}</span></button>
        ))}
      </div>

      {!list ? <Skeletons n={3} h={240} /> : current.length === 0 ? (
        <Empty icon={tab === 'completed' ? 'Trophy' : 'Inbox'} title={tab === 'pending' ? 'No pending requests.' : tab === 'active' ? 'No active swaps yet.' : tab === 'completed' ? 'Nothing completed yet.' : 'All clear.'}
          action={tab !== 'closed' && <Link to="/matches" className="btn btn-ink">Browse your matches</Link>}>
          {tab === 'pending' ? 'Propose a swap to someone from your matches.' : 'Accepted swaps will show up here with a learning plan.'}
        </Empty>
      ) : tab === 'pending' ? (
        <div className="stack" style={{ gap: 32 }}>
          {[['Incoming', incoming, Inbox], ['Sent', outgoing, Send]].map(([title, items, I]) => items.length > 0 && (
            <section key={title}>
              <h3 className="row" style={{ marginBottom: 14, fontSize: 16 }}><I size={16} /> {title} <span className="faint mono small">{items.length}</span></h3>
              <div className="grid grid-3 stagger">{items.map(e => <ExchangeCard key={e.id} ex={e} onAction={onAction} onRate={setRating} />)}</div>
            </section>
          ))}
        </div>
      ) : (
        <div className="grid grid-3 stagger">{current.map(e => <ExchangeCard key={e.id} ex={e} onAction={onAction} onRate={(x) => { setRating(x); setStars(5); setReview(''); }} />)}</div>
      )}

      {/* Swap confirmed — the two skills visibly trade places */}
      <Modal open={!!celebrate} onClose={() => setCelebrate(null)} width={520}>
        {celebrate && <div className="stack" style={{ textAlign: 'center', gap: 10 }}>
          <span className="badge badge-accepted" style={{ alignSelf: 'center' }}><Check size={12} /> {t('swap.confirmed')}</span>
          <SwapAnim a={user} b={celebrate.partner} aSkill={celebrate.iTeach.name} bSkill={celebrate.iLearn.name} />
          <h2>You teach <em>{celebrate.iTeach.name}</em> · {celebrate.partner.name.split(' ')[0]} teaches <em>{celebrate.iLearn.name}</em></h2>
          <p className="muted small" style={{ margin: 0 }}>{t('swap.confirmedText')}</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
            <Link to={`/messages?ex=${celebrate.id}`} className="btn"><MessageSquare size={15} /> {t('btn.message')}</Link>
            <Link to={`/studio/${celebrate.id}`} className="btn btn-ink"><PenLine size={15} /> {t('btn.studio')}</Link>
          </div>
        </div>}
      </Modal>

      <Modal open={!!rating} onClose={() => setRating(null)} width={460}>
        {rating && <div className="stack" style={{ gap: 16, textAlign: 'center', alignItems: 'center' }}>
          <Avatar user={rating.partner} size={64} />
          <h2>How was learning <em>{rating.iLearn.name}</em> with {rating.partner.name.split(' ')[0]}?</h2>
          <Stars value={stars} onChange={setStars} />
          <textarea className="textarea" rows={3} placeholder="A short note for their profile (optional)" value={review} onChange={e => setReview(e.target.value)} maxLength={300} />
          <div className="row"><button className="btn btn-ghost" onClick={() => setRating(null)}>Later</button><button className="btn btn-ink" onClick={submitRating}>Submit rating</button></div>
        </div>}
      </Modal>
    </div>
  );
}
