import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Send, Paperclip, Link2, FileText, ChevronLeft, PenLine, ExternalLink, X } from 'lucide-react';
import { api, timeAgo } from '../lib/api.js';
import { useAuth, useToast } from '../lib/context.jsx';
import { useT } from '../lib/i18n.jsx';
import { Avatar, Empty, Modal } from '../components/ui.jsx';

/** Messages module — chat + resource sharing between swap partners. */
export default function Messages() {
  const { user } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const exId = Number(params.get('ex')) || null;
  const [convos, setConvos] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [share, setShare] = useState(false);
  const [link, setLink] = useState({ title: '', url: '' });
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef();
  const fileRef = useRef();
  const lastId = useRef(0);

  const loadConvos = () => api('/conversations').then(setConvos).catch(() => setConvos([]));
  useEffect(() => { loadConvos(); }, []);

  // load thread + poll for new messages every 3 s
  useEffect(() => {
    if (!exId) return;
    lastId.current = 0; setMsgs([]);
    let alive = true;
    const pull = async () => {
      try {
        const fresh = await api(`/exchanges/${exId}/messages?after=${lastId.current}`);
        if (alive && fresh.length) { lastId.current = fresh[fresh.length - 1].id; setMsgs(m => [...m, ...fresh]); }
      } catch {}
    };
    pull();
    const iv = setInterval(pull, 3000);
    return () => { alive = false; clearInterval(iv); };
  }, [exId]);

  useEffect(() => { bodyRef.current?.scrollTo(0, bodyRef.current.scrollHeight); }, [msgs]);

  const post = async (payload) => {
    setBusy(true);
    try {
      const m = await api(`/exchanges/${exId}/messages`, { method: 'POST', body: payload });
      lastId.current = m.id; setMsgs(x => [...x, m]); loadConvos();
    } catch (e) { toast(e.message, 'error'); }
    setBusy(false);
  };
  const sendText = (e) => { e?.preventDefault(); if (!text.trim()) return; post({ kind: 'text', body: text }); setText(''); };
  const sendLink = async () => {
    if (!/^https?:\/\//.test(link.url)) return toast('Links must start with http(s)://', 'error');
    await post({ kind: 'link', title: link.title || link.url, url: link.url });
    setLink({ title: '', url: '' }); setShare(false);
  };
  const sendFile = (file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast('Files must be under 2 MB', 'error');
    const r = new FileReader();
    r.onload = async () => {
      try {
        const up = await api('/upload', { method: 'POST', body: { name: file.name, data: r.result } });
        await post({ kind: 'file', title: up.name, url: up.url, body: `${Math.ceil(up.size / 1024)} KB` });
        setShare(false);
      } catch (e) { toast(e.message, 'error'); }
    };
    r.readAsDataURL(file);
  };

  const active = convos?.find(c => c.id === exId);

  return (
    <div className="container page" style={{ paddingBottom: 90 }}>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div><span className="eyebrow">{t('f.msgd')}</span><h1 className="page-title" style={{ marginTop: 8 }}>{t('msg.title')}</h1></div>
      </div>

      {convos && convos.length === 0 ? (
        <Empty icon="MessagesSquare" title="No conversations yet." action={<Link to="/matches" className="btn btn-ink">{t('btn.findMatches')}</Link>}>Propose a swap and you can chat with your partner here.</Empty>
      ) : (
        <div className={`chat ${exId ? 'has-thread' : ''}`}>
          <aside className="convos">
            {(convos || []).map(c => (
              <button key={c.id} className={`convo ${c.id === exId ? 'on' : ''}`} onClick={() => setParams({ ex: c.id })}>
                <Avatar user={c.partner} size={40} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="row between"><b style={{ fontSize: 14 }}>{c.partner.name}</b><span className="tiny faint">{timeAgo(c.last?.created_at || c.updatedAt)}</span></div>
                  <div className="tiny faint">{c.iTeach.name} ⇄ {c.iLearn.name}</div>
                  <div className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.last ? (c.last.kind === 'text' ? c.last.body : `📎 ${c.last.title}`) : <i className="faint">{c.status === 'pending' ? 'Request pending' : 'Say hello 👋'}</i>}
                  </div>
                </div>
              </button>
            ))}
          </aside>

          <section className="thread">
            {!active ? (
              <div style={{ display: 'grid', placeItems: 'center', flex: 1, color: 'var(--ink-3)' }}>{t('msg.empty')}</div>
            ) : (
              <>
                <div className="thread-head">
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setParams({})} aria-label="Back"><ChevronLeft size={18} /></button>
                  <Avatar user={active.partner} size={36} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link to={`/u/${active.partner.id}`} style={{ fontWeight: 600 }}>{active.partner.name}</Link>
                    <div className="tiny faint">You teach {active.iTeach.name} · {active.partner.name.split(' ')[0]} teaches {active.iLearn.name}</div>
                  </div>
                  <span className={`badge badge-${active.status} hide-sm`}>{active.status === 'accepted' ? 'active' : active.status}</span>
                  {active.status !== 'pending' && <Link to={`/studio/${active.id}`} className="btn btn-sm"><PenLine size={14} /> <span className="hide-sm">Studio</span></Link>}
                </div>
                <div className="thread-body" ref={bodyRef}>
                  {msgs.length === 0 && <div className="small faint" style={{ textAlign: 'center', margin: 'auto' }}>No messages yet — break the ice!</div>}
                  {msgs.map(m => (
                    <div key={m.id} className={`bubble ${m.sender_id === user.id ? 'me' : ''}`}>
                      {m.kind !== 'text' && (
                        <a className="resource" href={m.url} target="_blank" rel="noreferrer">
                          {m.kind === 'file' ? <FileText size={18} /> : <Link2 size={18} />}
                          <span style={{ minWidth: 0 }}><b style={{ display: 'block', fontSize: 13 }}>{m.title}</b><span className="tiny" style={{ opacity: 0.7 }}>{m.kind === 'file' ? m.body : new URL(m.url, location.origin).hostname}</span></span>
                          <ExternalLink size={14} style={{ marginInlineStart: 'auto', opacity: 0.6 }} />
                        </a>
                      )}
                      {m.kind === 'link' && m.body && <div style={{ marginTop: 6 }}>{m.body}</div>}
                      {m.kind === 'text' && m.body}
                      <span className="time">{timeAgo(m.created_at)}</span>
                    </div>
                  ))}
                </div>
                <form className="composer" onSubmit={sendText}>
                  <button type="button" className="btn btn-ghost btn-icon" onClick={() => setShare(true)} aria-label={t('msg.share')}><Paperclip size={18} /></button>
                  <textarea rows={1} value={text} placeholder={t('msg.placeholder')} onChange={e => setText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); } }} />
                  <button className="btn btn-accent btn-icon" disabled={busy || !text.trim()} aria-label={t('btn.send')}><Send size={16} /></button>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      <Modal open={share} onClose={() => setShare(false)} width={440}>
        <div className="row between"><h2>{t('msg.share')}</h2><button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShare(false)}><X size={16} /></button></div>
        <div className="stack" style={{ marginTop: 16 }}>
          <label className="field"><span className="label">{t('msg.link')}</span><input className="input" placeholder="https://…" value={link.url} onChange={e => setLink(l => ({ ...l, url: e.target.value }))} /></label>
          <input className="input" placeholder="Title (optional)" value={link.title} onChange={e => setLink(l => ({ ...l, title: e.target.value }))} />
          <button className="btn btn-ink" onClick={sendLink} disabled={!link.url}><Link2 size={15} /> Share link</button>
          <div className="row small faint" style={{ justifyContent: 'center' }}>or</div>
          <input ref={fileRef} type="file" hidden onChange={e => sendFile(e.target.files[0])} />
          <button className="btn" onClick={() => fileRef.current.click()}><Paperclip size={15} /> Upload a {t('msg.file').toLowerCase()} (max 2 MB)</button>
        </div>
      </Modal>
    </div>
  );
}
