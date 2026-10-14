import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

/** Searchable multi-select list of students. options: [{ value, label }] */
export function StudentPicker({ options = [], value = [], onChange, disabledIds = [], height = 280 }) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())), [options, q]);
  const toggle = (id) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <div className="field">
      <div className="search-input" style={{ maxWidth: 'none' }}>
        <Search size={16} aria-hidden />
        <input className="input" type="search" placeholder="Search students…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
      </div>
      <div style={{ maxHeight: height, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.75rem' }}>
        {filtered.length === 0 && <p className="empty-inline">No matching students.</p>}
        {filtered.map((o) => (
          <label key={o.value} className="check" style={{ display: 'flex', opacity: disabledIds.includes(o.value) ? 0.5 : 1 }}>
            <input type="checkbox" checked={value.includes(o.value)} disabled={disabledIds.includes(o.value)} onChange={() => toggle(o.value)} />
            <span>{o.label}{disabledIds.includes(o.value) ? ' — already added' : ''}</span>
          </label>
        ))}
      </div>
      <span className="field__hint">{value.length} selected</span>
    </div>
  );
}
