import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { LEVELS } from '../lib/api.js';
import { SkillChip } from './ui.jsx';

/** Autocomplete skill picker with level — can also create a new custom skill. */
export default function SkillPicker({ catalog, value, onChange, kind, exclude = [] }) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState(kind === 'offer' ? 'Intermediate' : 'Beginner');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const ref = useRef();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const taken = new Set([...value, ...exclude].map(s => s.name.toLowerCase()));
  const options = useMemo(() => catalog
    .filter(s => !taken.has(s.name.toLowerCase()) && s.name.toLowerCase().includes(q.toLowerCase().trim()))
    .slice(0, 8), [catalog, q, value, exclude]); // eslint-disable-line
  const canCreate = q.trim().length > 1 && !catalog.some(s => s.name.toLowerCase() === q.trim().toLowerCase()) && !taken.has(q.trim().toLowerCase());

  const add = (skill) => {
    onChange([...value, { ...skill, level }]);
    setQ(''); setHi(0);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, options.length - (canCreate ? 0 : 1))); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (options[hi]) add(options[hi]);
      else if (canCreate) add({ name: q.trim(), category: 'Other' });
    }
  };

  return (
    <div className="stack" style={{ gap: 10 }}>
      <div className="row" ref={ref} style={{ position: 'relative', alignItems: 'stretch' }}>
        <input className="input" value={q} placeholder={kind === 'offer' ? 'e.g. Video Editing' : 'e.g. Python Programming'}
          onFocus={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true); setHi(0); }} onKeyDown={onKey} />
        <select className="select" style={{ width: 150, flex: 'none' }} value={level} onChange={e => setLevel(e.target.value)} aria-label="Level">
          {LEVELS.map(l => <option key={l}>{l}</option>)}
        </select>
        {open && (options.length > 0 || canCreate) && (
          <div className="dropdown">
            {options.map((s, i) => (
              <button type="button" key={s.id} className={i === hi ? 'hi' : ''} onMouseDown={(e) => { e.preventDefault(); add(s); }}>
                {s.name} <span className="small faint">{s.category}</span>
              </button>
            ))}
            {canCreate && (
              <button type="button" className={hi === options.length ? 'hi' : ''} onMouseDown={(e) => { e.preventDefault(); add({ name: q.trim(), category: 'Other' }); }}>
                <span className="row" style={{ gap: 6 }}><Plus size={14} /> Add “{q.trim()}”</span> <span className="small faint">new skill</span>
              </button>
            )}
          </div>
        )}
      </div>
      <div className="skill-row">
        {value.length === 0 && <span className="small faint">Nothing added yet.</span>}
        {value.map((s, i) => (
          <SkillChip key={s.name} skill={s} kind={kind} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
        ))}
      </div>
    </div>
  );
}
