import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X, LayoutGrid, Users, SlidersHorizontal } from 'lucide-react';
import { api } from '../lib/api.js';
import { useT } from '../lib/i18n.jsx';
import { useAuth } from '../lib/context.jsx';
import { Empty, Skeletons, Avatar, CategoryIcon } from '../components/ui.jsx';
import StudentCard from '../components/StudentCard.jsx';
import RequestModal from '../components/RequestModal.jsx';

export default function Discover() {
  const { user } = useAuth();
  const { t } = useT();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || 'skills';
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const [level, setLevel] = useState('');
  const [department, setDepartment] = useState('');
  const [mode, setMode] = useState('');
  const [sort, setSort] = useState('match');
  const [showFilters, setShowFilters] = useState(false);

  const [skills, setSkills] = useState(null);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState(null);
  const [target, setTarget] = useState(null);
  const [input, setInput] = useState(q);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  useEffect(() => {
    api('/skills').then(setSkills);
    api('/categories').then(setCategories);
    api('/departments').then(setDepartments);
  }, []);

  // debounce search typing into the URL
  useEffect(() => { const t = setTimeout(() => input !== q && update({ q: input }), 250); return () => clearTimeout(t); }, [input]); // eslint-disable-line
  useEffect(() => { setInput(q); }, [q]);

  useEffect(() => {
    if (view !== 'students') return;
    setStudents(null);
    const qs = new URLSearchParams({ q, category, level, department, mode, sort }).toString();
    api(`/students?${qs}`).then(setStudents).catch(() => setStudents([]));
  }, [view, q, category, level, department, mode, sort]);

  const filteredSkills = useMemo(() => (skills || []).filter(s =>
    s.offeredBy > 0 && (!category || s.category === category) && (!q || s.name.toLowerCase().includes(q.toLowerCase()))), [skills, q, category]);
  const myWantIds = new Set(user.wants.map(s => s.id));
  const activeFilters = [level, department, mode].filter(Boolean).length;

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{t('market.eyebrow')}</span>
          <h1 className="page-title" style={{ marginTop: 8 }}>{t('market.title')}</h1>
        </div>
        <div className="seg">
          <button className={view === 'skills' ? 'active' : ''} onClick={() => update({ view: 'skills' })}><LayoutGrid size={15} /> {t('market.skills')}</button>
          <button className={view === 'students' ? 'active' : ''} onClick={() => update({ view: 'students' })}><Users size={15} /> {t('market.students')}</button>
        </div>
      </div>

      <div className="search">
        <Search size={19} className="faint" />
        <input value={input} onChange={e => setInput(e.target.value)} placeholder={view === 'skills' ? t('market.searchSkills') : t('market.searchStudents')} aria-label="Search" />
        {input && <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setInput(''); update({ q: '' }); }} aria-label="Clear"><X size={16} /></button>}
        {view === 'students' && (
          <button className={`btn btn-sm ${activeFilters ? 'btn-ink' : ''}`} onClick={() => setShowFilters(s => !s)}>
            <SlidersHorizontal size={14} /> {t('market.filters')}{activeFilters ? ` · ${activeFilters}` : ''}
          </button>
        )}
      </div>

      <div className="cat-scroll" style={{ margin: '18px 0 26px' }}>
        <button className={`chip chip-btn ${!category ? 'active' : ''}`} onClick={() => update({ category: '' })}>{t('market.all')}</button>
        {categories.map(c => (
          <button key={c.name} className={`chip chip-btn ${category === c.name ? 'active' : ''}`} onClick={() => update({ category: category === c.name ? '' : c.name })}>{c.name}</button>
        ))}
      </div>

      {view === 'students' && showFilters && (
        <div className="card grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 24, animation: 'rise .3s var(--ease)' }}>
          <label className="field"><span className="label">Teacher level</span>
            <select className="select" value={level} onChange={e => setLevel(e.target.value)}><option value="">Any level</option><option>Beginner</option><option>Intermediate</option><option>Expert</option></select></label>
          <label className="field"><span className="label">Department</span>
            <select className="select" value={department} onChange={e => setDepartment(e.target.value)}><option value="">All departments</option>{departments.map(d => <option key={d}>{d}</option>)}</select></label>
          <label className="field"><span className="label">Meeting mode</span>
            <select className="select" value={mode} onChange={e => setMode(e.target.value)}><option value="">Any</option><option>Online</option><option>On-campus</option></select></label>
          <label className="field"><span className="label">Sort by</span>
            <select className="select" value={sort} onChange={e => setSort(e.target.value)}><option value="match">Best match for me</option><option value="rating">Top rated</option><option value="new">Newest</option></select></label>
        </div>
      )}

      {view === 'skills' ? (
        !skills ? <Skeletons n={8} h={150} /> : filteredSkills.length === 0 ? (
          <Empty icon="Sprout" title="No one teaches that — yet." action={<button className="btn" onClick={() => update({ q: '', category: '' })}>Clear search</button>}>
            Add it to your “want to learn” list and you’ll be matched as soon as someone offers it.
          </Empty>
        ) : (
          <div className="grid grid-4 stagger">
            {filteredSkills.map(s => (
              <button key={s.id} className="card card-hover skill-tile" onClick={() => update({ view: 'students', q: s.name, category: '' })}>
                <div className="row between" style={{ width: '100%' }}>
                  <CategoryIcon category={s.category} />
                  {myWantIds.has(s.id) && <span className="badge badge-mutual">On your list</span>}
                </div>
                <div>
                  <h3>{s.name}</h3>
                  <div className="small faint">{s.category}</div>
                </div>
                <div className="row between" style={{ width: '100%', marginTop: 'auto' }}>
                  <div className="avatar-stack">{s.teachers.slice(0, 4).map(x => <Avatar key={x.id} user={x} size={26} />)}</div>
                  <span className="small muted">{s.offeredBy} teach · {s.wantedBy} want</span>
                </div>
              </button>
            ))}
          </div>
        )
      ) : !students ? <Skeletons /> : students.length === 0 ? (
        <Empty title="No students found." action={<button className="btn" onClick={() => { update({ q: '', category: '' }); setLevel(''); setDepartment(''); setMode(''); }}>Reset filters</button>}>
          Try a broader search or remove some filters.
        </Empty>
      ) : (
        <>
          <p className="small muted" style={{ margin: '-8px 0 16px' }}>{students.length} student{students.length > 1 ? 's' : ''}{q ? <> teaching “<b>{q}</b>”</> : ''} · ranked by {sort === 'match' ? 'how well they match you' : sort === 'rating' ? 'rating' : 'newest'}</p>
          <div className="grid grid-3 stagger">
            {students.map(s => <StudentCard key={s.id} student={s} onPropose={setTarget} highlight={q} />)}
          </div>
        </>
      )}

      <RequestModal open={!!target} partner={target} onClose={() => setTarget(null)}
        defaultTeach={target?.match?.iTeach?.[0]?.id} defaultLearn={target?.match?.theyTeach?.[0]?.id || target?.offers?.find(o => o.name.toLowerCase().includes(q.toLowerCase()))?.id} />
    </div>
  );
}
