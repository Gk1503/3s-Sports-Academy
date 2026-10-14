const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** Amounts from the API are integer paise. */
export const money = (paise) => (paise === null || paise === undefined ? '—' : inr.format(paise / 100));

export function date(value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  // Day-level fields are stored at UTC midnight; format in UTC so they don't shift.
  return d.toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
}

export const dateTime = (value) =>
  value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';

export const isoDay = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const addDays = (d, n) => new Date(new Date(d).getTime() + n * 86400000);
export const toInputDate = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

export const fullName = (p) => (p ? [p.firstName, p.lastName].filter(Boolean).join(' ') : '');
export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');

export const titleCase = (s = '') => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function ageFrom(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}

export const pct = (v) => (v === null || v === undefined ? '—' : `${v}%`);
export const telHref = (phone = '') => `tel:${phone.replace(/[^\d+]/g, '')}`;
