import { AlertTriangle, Inbox } from 'lucide-react';
import { Button } from './Button';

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
