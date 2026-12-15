import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, BadgeCheck, Printer, ThumbsUp, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth, useToast } from '../lib/context.jsx';
import { useT } from '../lib/i18n.jsx';
import { Avatar, Empty, Icon, IconTile, Logo, Modal } from '../components/ui.jsx';

const fmt = (iso) => new Date(iso.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** A printable certificate of completion. */
function Certificate({ c, user }) {
  return (
    <div className="cert" style={{ padding: 34, textAlign: 'center' }} id="print-cert">
      <div className="row between" style={{ marginBottom: 26 }}><Logo /><span className="mono tiny faint">{c.code}</span></div>
      <div className="tiny faint" style={{ letterSpacing: '.12em', textTransform: 'uppercase' }}>Certificate of {c.role === 'Learner' ? 'learning' : 'mentorship'}</div>
      <div className="small muted" style={{ marginTop: 18 }}>This certifies that</div>
      <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-.03em', margin: '4px 0' }}>{user.name}</div>
      <div className="small muted">has successfully {c.role === 'Learner' ? 'learned' : 'taught'}</div>
      <div style={{ fontSize: 22, fontWeight: 650, color: 'var(--brand-2)', margin: '6px 0 4px' }}>{c.skill}</div>
      <div className="small muted">{c.role === 'Learner' ? 'from' : 'to'} <b>{c.partner.name}</b> through {c.sessions} peer sessions on Looply.</div>
      <div className="row between" style={{ marginTop: 34, alignItems: 'flex-end' }}>
        <div style={{ textAlign: 'start' }}><div className="small" style={{ fontWeight: 600 }}>{fmt(c.date)}</div><div className="tiny faint">Date issued</div></div>
        <span className="seal"><Award size={22} /></span>
        <div style={{ textAlign: 'end' }}><div className="small" style={{ fontWeight: 600 }}>{c.partner.name}</div><div className="tiny faint">{c.role === 'Learner' ? 'Peer mentor' : 'Peer learner'}</div></div>
      </div>
    </div>
  );
}

export default function Passport() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(null);

  const load = () => api(`/passport/${id}`).then(setD).catch(e => setErr(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line

  if (err) return <div className="container page"><Empty title="Passport not found.">{err}</Empty></div>;
  if (!d) return <div className="container page"><div className="skeleton" style={{ height: 300 }} /></div>;

  const u = d.user, isMe = me.id === u.id;
  const earned = d.achievements.filter(a => a.earned).length;
  const endorseCount = Object.fromEntries(d.endorsements.map(e => [e.skillId, e]));

  const endorse = async (skill) => {
    try {
      const r = await api('/endorse', { method: 'POST', body: { userId: u.id, skillId: skill.id } });
      toast(r.endorsed ? `You endorsed ${u.name.split(' ')[0]} for ${skill.name}` : 'Endorsement removed');
      load();
    } catch (e) { toast(e.message, 'error'); }
  };

  const print = () => {
    const html = document.getElementById('print-cert').outerHTML;
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return toast('Allow pop-ups to print', 'error');
    w.document.write(`<html><head><title>${open.code}</title>${[...document.querySelectorAll('style,link[rel=stylesheet]')].map(n => n.outerHTML).join('')}</head><body style="padding:40px;background:#fff">${html}</body></html>`);
    w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  return (
    <div className="container page">
      <section className="passport-cover">
        <div className="row wrap" style={{ gap: 20, position: 'relative', zIndex: 1 }}>
          <Avatar user={u} size={88} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="tiny" style={{ opacity: 0.6, letterSpacing: '.12em', textTransform: 'uppercase' }}>{t('pass.title')}</div>
            <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-.03em', margin: '4px 0' }}>{u.name}</h1>
            <div className="small" style={{ opacity: 0.7 }}>{u.department} · Semester {u.semester} · Member since {fmt(u.createdAt).split(' ').slice(1).join(' ')}</div>
          </div>
          <div className="row" style={{ gap: 26 }}>
            {[[d.certificates.length, t('pass.certs')], [d.endorsements.reduce((s, e) => s + e.count, 0), t('pass.endorse')], [`${earned}/${d.achievements.length}`, t('pass.ach')]].map(([n, l]) => (
              <div key={l}><div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.03em' }}>{n}</div><div className="tiny" style={{ opacity: 0.6 }}>{l}</div></div>
            ))}
          </div>
        </div>
      </section>

      <h2 className="section-title" style={{ fontSize: 22, margin: '34px 0 14px' }}>{t('pass.certs')}</h2>
      {d.certificates.length === 0 ? (
        <Empty icon="Award" title="No certificates yet." action={isMe && <Link to="/matches" className="btn btn-ink">{t('btn.findMatches')}</Link>}>Complete an exchange to earn a learner and a mentor certificate.</Empty>
      ) : (
        <div className="grid grid-3">
          {d.certificates.map(c => (
            <button key={c.code} className="cert card-hover" style={{ textAlign: 'start', cursor: 'pointer', font: 'inherit' }} onClick={() => setOpen(c)}>
              <div className="row between"><span className={`badge ${c.role === 'Learner' ? 'badge-completed' : 'badge-mutual'}`}>{c.role}</span><span className="mono tiny faint">{c.code}</span></div>
              <div style={{ fontSize: 18, fontWeight: 650, margin: '16px 0 4px' }}>{c.skill}</div>
              <div className="small muted">{c.role === 'Learner' ? 'Learned from' : 'Taught to'} {c.partner.name} · {c.sessions} sessions</div>
              <div className="row between" style={{ marginTop: 18 }}><span className="tiny faint">{fmt(c.date)}</span><span className="seal" style={{ width: 34, height: 34 }}><Award size={16} /></span></div>
            </button>
          ))}
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 22, marginTop: 34 }}>
        <section>
          <h2 className="section-title" style={{ fontSize: 22, marginBottom: 6 }}>{t('pass.endorse')}</h2>
          <p className="small muted" style={{ margin: '0 0 14px' }}>{d.canEndorse ? `You’ve swapped with ${u.name.split(' ')[0]} — vouch for the skills you saw.` : 'Only swap partners can endorse a skill.'}</p>
          <div className="stack" style={{ gap: 8 }}>
            {u.offers.map(s => {
              const e = endorseCount[s.id], mine = d.myEndorsements.includes(s.id);
              return (
                <div key={s.id} className="card row" style={{ padding: 14 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 14 }}>{s.name}</b> <span className="tiny faint">{s.level}</span>
                    <div className="tiny faint">{e ? `Endorsed by ${e.by.slice(0, 3).join(', ')}` : 'No endorsements yet'}</div>
                  </div>
                  {e && <span className="badge badge-accepted"><BadgeCheck size={12} /> {e.count}</span>}
                  {d.canEndorse && <button className={`btn btn-sm ${mine ? 'btn-ink' : ''}`} onClick={() => endorse(s)}><ThumbsUp size={13} /> {mine ? 'Endorsed' : 'Endorse'}</button>}
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="section-title" style={{ fontSize: 22, marginBottom: 6 }}>{t('pass.ach')}</h2>
          <p className="small muted" style={{ margin: '0 0 14px' }}>{earned} of {d.achievements.length} unlocked</p>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
            {d.achievements.map(a => (
              <div key={a.id} className={`badge-tile ${a.earned ? '' : 'locked'}`}>
                <IconTile name={a.icon} size={38} tint={a.earned ? 'var(--brand-soft)' : 'var(--bg-2)'} color={a.earned ? 'var(--brand-2)' : 'var(--ink-3)'} />
                <div style={{ minWidth: 0 }}>
                  <b style={{ fontSize: 13.5 }}>{a.title}</b>
                  <div className="tiny faint">{a.desc}</div>
                  {!a.earned && <div className="progress" style={{ marginTop: 6, height: 4 }}><i style={{ width: `${Math.min(100, (a.value / a.goal) * 100)}%` }} /></div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} width={680}>
        {open && <>
          <div className="row between" style={{ marginBottom: 14 }}>
            <b>Certificate</b>
            <div className="row"><button className="btn btn-sm" onClick={print}><Printer size={14} /> Print / PDF</button><button className="btn btn-ghost btn-icon btn-sm" onClick={() => setOpen(null)}><X size={16} /></button></div>
          </div>
          <Certificate c={open} user={u} />
        </>}
      </Modal>
    </div>
  );
}
