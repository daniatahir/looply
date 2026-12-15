import { Link } from 'react-router-dom';
import { Star, ArrowUpRight } from 'lucide-react';
import { useT } from '../lib/i18n.jsx';
import { Avatar, ScoreRing, SkillChip } from './ui.jsx';

/** Card used in the marketplace grid & search results. */
export default function StudentCard({ student, onPropose, highlight = '' }) {
  const { t } = useT();
  const m = student.match;
  const h = highlight.toLowerCase();
  const offers = [...student.offers].sort((a, b) => (h && b.name.toLowerCase().includes(h)) - (h && a.name.toLowerCase().includes(h)));
  return (
    <article className="card card-hover student-card">
      <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
        <Avatar user={student} size={52} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <Link to={`/u/${student.id}`} className="name" style={{ display: 'block' }}>{student.name}</Link>
          <div className="small muted">{student.department || 'Student'} · Sem {student.semester}</div>
          <div className="small row" style={{ gap: 4, marginTop: 3 }}>
            {student.rating.count ? <><Star size={13} fill="var(--star)" color="var(--star)" /> <b>{student.rating.avg}</b> ·</> : null}
            <span className="faint">{student.swaps} swap{student.swaps === 1 ? '' : 's'}</span>
            {m?.type === 'mutual' && <span className="badge badge-mutual" style={{ marginInlineStart: 6 }}>Perfect swap</span>}
          </div>
        </div>
        {m && <ScoreRing score={m.score} size={46} />}
      </div>
      <div>
        <span className="skill-row-label">Teaches</span>
        <div className="skill-row">{offers.slice(0, 4).map(s => <SkillChip key={s.id} skill={s} kind="offer" />)}</div>
      </div>
      <div>
        <span className="skill-row-label">Wants to learn</span>
        <div className="skill-row">{student.wants.slice(0, 3).map(s => <SkillChip key={s.id} skill={s} kind="want" showLevel={false} />)}</div>
      </div>
      <div className="row" style={{ marginTop: 'auto', paddingTop: 4 }}>
        <button className="btn btn-ink btn-sm" onClick={() => onPropose(student)}>{t('btn.propose')}</button>
        <Link to={`/u/${student.id}`} className="btn btn-sm btn-ghost">{t('btn.profile')} <ArrowUpRight size={14} /></Link>
      </div>
    </article>
  );
}
