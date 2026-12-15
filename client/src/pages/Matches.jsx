import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Link2, CalendarDays, ArrowUpRight } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/context.jsx';
import { Avatar, Empty, ScoreRing, SkillChip, Skeletons, SwapAnim } from '../components/ui.jsx';
import { useT } from '../lib/i18n.jsx';
import RequestModal from '../components/RequestModal.jsx';

const TABS = [
  ['mutual', 'Perfect swaps'],
  ['learn', 'Can teach you'],
  ['teach', 'Want your skills'],
  ['related', 'Related'],
];

function MatchCard({ m, onPropose, big, me }) {
  const first = m.user.name.split(' ')[0];
  return (
    <article className="card card-hover stack" style={{ gap: 16, padding: big ? 24 : 20 }}>
      <div className="row" style={{ alignItems: 'center' }}>
        <Avatar user={m.user} size={big ? 54 : 46} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/u/${m.user.id}`} style={{ fontWeight: 600, fontSize: big ? 18 : 16 }}>{m.user.name}</Link>
          <div className="small muted">{m.user.department} · Sem {m.user.semester}</div>
          {m.type === 'mutual' && <span className="badge badge-mutual" style={{ marginTop: 6 }}>Perfect swap</span>}
        </div>
        <ScoreRing score={m.score} size={big ? 62 : 50} />
      </div>

      {m.type === 'mutual' ? (
        <div style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 14, padding: '0 12px' }}>
          <SwapAnim a={me} b={m.user} aSkill={m.iTeach[0].name} bSkill={m.theyTeach[0].name} small />
        </div>
      ) : (
        <div className="skill-row">
          {(m.type === 'teach' ? m.user.wants : m.user.offers).slice(0, 4).map(s => <SkillChip key={s.id} skill={s} kind={m.type === 'teach' ? 'want' : 'offer'} showLevel={m.type !== 'teach'} />)}
        </div>
      )}

      <div className="stack" style={{ gap: 6 }}>
        {m.reasons.slice(m.type === 'mutual' ? 1 : 0, 4).map(r => <div className="reason" key={r}><CheckCircle2 size={14} />{r}</div>)}
      </div>

      <div className="row" style={{ marginTop: 'auto' }}>
        <button className={`btn btn-sm ${m.type === 'mutual' ? 'btn-accent' : 'btn-ink'}`} onClick={() => onPropose(m)}>Propose swap <ArrowRight size={14} /></button>
        <Link to={`/u/${m.user.id}`} className="btn btn-sm btn-ghost">View profile <ArrowUpRight size={14} /></Link>
      </div>
    </article>
  );
}

function ChainCard({ chain }) {
  return (
    <div className="card" style={{ padding: 22 }}>
      <div className="row between wrap" style={{ marginBottom: 18 }}>
        <span className="badge"><Link2 size={11} /> 3-way swap chain</span>
        <span className="small faint">Everyone teaches one, learns one</span>
      </div>
      <div className="chain">
        {chain.members.map((u, i) => (
          <div key={u.id} style={{ display: 'contents' }}>
            <Link to={`/u/${u.id}`} className="chain-node"><Avatar user={u} size={44} />{i === 0 ? 'You' : u.name.split(' ')[0]}</Link>
            {i < 2 && <div className="chain-link"><b style={{ color: 'var(--ink)' }}>{chain.links[i].skill}</b>→</div>}
          </div>
        ))}
      </div>
      <p className="small faint" style={{ margin: '14px 0 0', textAlign: 'right' }}>↺ …and {chain.members[2].name.split(' ')[0]} teaches you {chain.links[2].skill}, closing the loop.</p>
    </div>
  );
}

export default function Matches() {
  const { user } = useAuth();
  const { t } = useT();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('mutual');
  const [target, setTarget] = useState(null);

  useEffect(() => { api('/matches').then(d => { setData(d); if (!d.matches.some(m => m.type === 'mutual')) setTab('learn'); }); }, [user]);

  const counts = Object.fromEntries(TABS.map(([k]) => [k, data?.matches.filter(m => m.type === k).length || 0]));
  const list = data?.matches.filter(m => m.type === tab) || [];

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{t('matches.eyebrow')}</span>
          <h1 className="page-title" style={{ marginTop: 8 }}>{t('matches.title')}</h1>
          <p className="muted">
            {t('matches.sub')}
          </p>
        </div>
        <div className="card" style={{ padding: '14px 18px', maxWidth: 360 }}>
          <div className="small faint" style={{ marginBottom: 8 }}>Matching on</div>
          <div className="skill-row" style={{ marginBottom: 8 }}>{user.offers.slice(0, 3).map(s => <SkillChip key={s.id} skill={s} />)}</div>
          <div className="skill-row">{user.wants.slice(0, 3).map(s => <SkillChip key={s.id} skill={s} kind="want" showLevel={false} />)}</div>
          <div className="small faint row" style={{ marginTop: 10, gap: 6 }}><CalendarDays size={13} /> {user.availability.join(', ') || 'No days set'} · <Link to="/profile" style={{ textDecoration: 'underline' }}>Edit</Link></div>
        </div>
      </div>

      {!data ? <Skeletons n={3} h={300} /> : !data.profileComplete ? (
        <Empty icon="Puzzle" title="Add your skills to get matched." action={<Link to="/profile" className="btn btn-ink">Complete my profile</Link>}>
          We need at least one skill you can teach and one you want to learn.
        </Empty>
      ) : (
        <>
          <div className="tabs-line">
            {TABS.map(([k, l]) => (
              <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t('matches.' + k)} <span className="count">{counts[k]}</span></button>
            ))}
          </div>
          {list.length === 0 ? (
            <Empty title={tab === 'mutual' ? 'No perfect swaps yet.' : 'Nothing here yet.'}>
              {tab === 'mutual' ? 'Try adding more skills to teach or learn — or check a swap chain below.' : 'Check the other tabs, or broaden your skill lists.'}
            </Empty>
          ) : (
            <div className="grid grid-3 stagger">
              {list.map(m => <MatchCard key={m.user.id} m={m} me={user} big={tab === 'mutual'} onPropose={setTarget} />)}
            </div>
          )}

          {data.chains.length > 0 && (
            <section style={{ marginTop: 56 }}>
              <span className="eyebrow">Beyond 1-to-1</span>
              <h2 className="section-title" style={{ fontSize: 28, margin: '10px 0 8px' }}>{t('matches.chains')}</h2>
              <p className="muted" style={{ margin: '0 0 20px', maxWidth: 560 }}>When a direct swap isn’t possible, a loop of three students can still make everyone happy. Start the chain by proposing to the first person.</p>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(440px, 100%), 1fr))' }}>
                {data.chains.map((c, i) => <ChainCard key={i} chain={c} />)}
              </div>
            </section>
          )}
        </>
      )}

      <RequestModal open={!!target} partner={target?.user} onClose={() => setTarget(null)}
        defaultTeach={target?.iTeach?.[0]?.id} defaultLearn={target?.theyTeach?.[0]?.id} />
    </div>
  );
}
