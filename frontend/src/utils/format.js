export function date(value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  // Day-level fields are stored at UTC midnight; format in UTC so they don't shift.
  return d.toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');

export const telHref = (phone = '') => `tel:${phone.replace(/[^\d+]/g, '')}`;
