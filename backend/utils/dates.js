/** Normalise any date input to UTC midnight so a "day" is a stable key. */
export function toDay(input) {
  const d = new Date(input);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Parse a YYYY-MM-DD string as a UTC day. */
export function parseDay(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export const addDays = (d, n) => new Date(d.getTime() + n * 86400000);

export const todayUTC = () => toDay(new Date());

export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
