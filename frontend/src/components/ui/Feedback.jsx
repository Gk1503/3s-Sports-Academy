import { AlertTriangle, Inbox } from 'lucide-react';
import { Button } from './Button';
import { STATUS_TONE } from '../../utils/constants';
import { titleCase } from '../../utils/format';

export function Spinner({ label = 'Loading' }) {
  return <span className="spinner" role="status" aria-label={label} />;
}

export function PageLoader() {
  return <div className="page-loader"><Spinner /></div>;
}

export function Skeleton({ width = '100%', height = 16, radius, style }) {
  return <div className="skeleton" style={{ width, height, borderRadius: radius, ...style }} aria-hidden />;
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="state">
      <div className="state__icon"><Icon size={24} aria-hidden /></div>
      <p className="state__title">{title}</p>
      {message && <p>{message}</p>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Could not load this content' }) {
  return (
    <div className="state state--error" role="alert">
      <div className="state__icon"><AlertTriangle size={24} aria-hidden /></div>
      <p className="state__title">{title}</p>
      <p>{error?.message || 'Please try again.'}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry} style={{ marginTop: 12 }}>Try again</Button>}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge ${tone !== 'neutral' ? `badge--${tone}` : ''}`}>{children}</span>;
}

export function StatusBadge({ status, label }) {
  if (!status) return <Badge>—</Badge>;
  return <Badge tone={STATUS_TONE[status] || 'neutral'}>{label || titleCase(status)}</Badge>;
}

export function Alert({ tone = 'info', children, icon: Icon }) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      {Icon && <Icon size={18} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />}
      <div>{children}</div>
    </div>
  );
}

/** Standard loading / error / empty switch for query results. */
export function QueryState({ query, empty, emptyProps, skeleton, children }) {
  if (query.isLoading) return skeleton ?? <PageLoader />;
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (empty) return <EmptyState {...emptyProps} />;
  return children;
}
