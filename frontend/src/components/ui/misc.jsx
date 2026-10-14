import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { initials } from '../../utils/format';
import { mediaUrl } from '../../services/api';

export function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search', delay = 350 }) {
  const [v, setV] = useState(value || '');
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    // External value changed (e.g. filters cleared via URL): sync the input.
    setPrev(value);
    setV(value || '');
  }
  useEffect(() => {
    if ((value || '') === v) return undefined;
    const t = setTimeout(() => onChange(v), delay);
    return () => clearTimeout(t);
  }, [v, value, onChange, delay]);
  return (
    <div className="search-input">
      <Search size={16} aria-hidden />
      <input type="search" className="input" aria-label={label} placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
    </div>
  );
}

export function Tabs({ tabs, value, onChange, label = 'Sections' }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" className="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        {items.map((item, i) => (
          <li key={i}>
            {item.to && i < items.length - 1 ? <Link to={item.to}>{item.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{item.label}</span>}
            {i < items.length - 1 && <ChevronRight size={14} aria-hidden />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, subtitle, breadcrumbs, actions }) {
  return (
    <header className="page-header">
      <div>
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'navy', to }) {
  const body = (
    <>
      <div className={`stat-card__icon stat-card__icon--${tone}`}>{Icon && <Icon size={20} aria-hidden />}</div>
      <div>
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value tabular">{value}</p>
        {hint && <p className="stat-card__hint">{hint}</p>}
      </div>
    </>
  );
  return to ? <Link to={to} className="stat-card card">{body}</Link> : <div className="stat-card card">{body}</div>;
}

export function Avatar({ name, src, size }) {
  return <span className={`avatar ${size ? `avatar--${size}` : ''}`} aria-hidden>{src ? <img src={mediaUrl(src)} alt="" /> : initials(name)}</span>;
}

export function Toolbar({ children }) {
  return <div className="toolbar">{children}</div>;
}
