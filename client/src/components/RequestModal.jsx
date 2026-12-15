import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wand2, Send } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth, useToast } from '../lib/context.jsx';
import { Avatar, Modal, SwapAnim } from './ui.jsx';

/** Propose a skill swap to another student. */
export default function RequestModal({ open, onClose, partner, defaultTeach, defaultLearn }) {
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [teach, setTeach] = useState('');
  const [learn, setLearn] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState('');

  const wantedByThem = useMemo(() => new Set(partner?.wants?.map(s => s.id)), [partner]);
  const wantedByMe = useMemo(() => new Set(user?.wants?.map(s => s.id)), [user]);
  const myOffers = useMemo(() => [...(user?.offers || [])].sort((a, b) => wantedByThem.has(b.id) - wantedByThem.has(a.id)), [user, wantedByThem]);
  const theirOffers = useMemo(() => [...(partner?.offers || [])].sort((a, b) => wantedByMe.has(b.id) - wantedByMe.has(a.id)), [partner, wantedByMe]);

  useEffect(() => {
    if (!open) return;
    setTeach(String(defaultTeach || myOffers[0]?.id || ''));
    setLearn(String(defaultLearn || theirOffers[0]?.id || ''));
    setMessage(''); setError('');
  }, [open]); // eslint-disable-line

  if (!partner) return null;
  const first = partner.name.split(' ')[0];
  const nameOf = (list, id) => list.find(s => String(s.id) === String(id))?.name;

  const draft = async () => {
    setDrafting(true);
    try {
      const r = await api('/ai/draft-request', { method: 'POST', body: { receiverId: partner.id, teachSkillId: Number(teach), learnSkillId: Number(learn) } });
      setMessage(r.message);
    } catch (e) { toast(e.message, 'error'); }
    setDrafting(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/exchanges', { method: 'POST', body: { receiverId: partner.id, teachSkillId: Number(teach), learnSkillId: Number(learn), message } });
      toast(`Swap request sent to ${first}`);
      onClose();
      nav('/exchanges?tab=pending');
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <Modal open={open} onClose={onClose}>
      <div className="row" style={{ marginBottom: 18 }}>
        <Avatar user={partner} size={46} />
        <div>
          <div className="eyebrow">Propose a swap</div>
          <div style={{ fontWeight: 600, fontSize: 17 }}>{partner.name}</div>
        </div>
      </div>

      {!myOffers.length ? (
        <div className="stack">
          <h2>Add a skill you can teach first</h2>
          <p className="muted">Swaps are two-way. Tell people what you can offer and you’ll be able to send requests.</p>
          <Link to="/profile" className="btn btn-ink" onClick={onClose}>Add my skills</Link>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} style={{ gap: 16 }}>
          <h2>Teach {nameOf(myOffers, teach) ? <em>{nameOf(myOffers, teach)}</em> : 'something'},<br />learn {nameOf(theirOffers, learn) ? <em>{nameOf(theirOffers, learn)}</em> : 'something'}.</h2>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <label className="field">
              <span className="label">You’ll teach</span>
              <select className="select" value={teach} onChange={e => setTeach(e.target.value)}>
                {myOffers.map(s => <option key={s.id} value={s.id}>{s.name}{wantedByThem.has(s.id) ? ` — ${first} wants this ★` : ''}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="label">You’ll learn</span>
              <select className="select" value={learn} onChange={e => setLearn(e.target.value)}>
                {theirOffers.map(s => <option key={s.id} value={s.id}>{s.name}{wantedByMe.has(s.id) ? ' — on your list ★' : ''}</option>)}
              </select>
            </label>
          </div>
          <div style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 14, padding: '0 14px' }}>
            <SwapAnim a={user} b={partner} aSkill={nameOf(myOffers, teach) || '…'} bSkill={nameOf(theirOffers, learn) || '…'} small />
          </div>
          <label className="field">
            <span className="row between">
              <span className="label">Message</span>
              <button type="button" className="btn btn-sm btn-ghost" onClick={draft} disabled={drafting}>
                {drafting ? <span className="spinner" /> : <Wand2 size={14} />} Write it for me
              </button>
            </span>
            <textarea className="textarea" rows={4} value={message} onChange={e => setMessage(e.target.value)} placeholder={`Say hi to ${first} — when are you free, how you’d like to learn…`} maxLength={500} />
          </label>
          {error && <div className="form-error">{error}</div>}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-ink" disabled={busy || !teach || !learn}>{busy ? <span className="spinner" /> : <Send size={15} />} Send request</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
