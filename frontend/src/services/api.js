import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

/** Normalised error with a user-friendly message and field details. */
export class ApiRequestError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response) {
      const { status, data } = err.response;
      const e = data?.error || {};
      return Promise.reject(new ApiRequestError(e.message || `Request failed (${status})`, { status, code: e.code, details: e.details }));
    }
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    return Promise.reject(new ApiRequestError(offline ? 'You appear to be offline.' : 'Unable to reach the server. Please try again.', { status: 0 }));
  },
);

/** GET returning { data, meta }. */
export async function get(url, params) {
  const res = await api.get(url, { params: clean(params) });
  return { data: res.data.data, meta: res.data.meta };
}

function clean(params) {
  if (!params) return undefined;
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== 'all'));
}

/** Resolve stored media URLs (relative /uploads paths come from the API host when it differs). */
export function mediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('/uploads') && API_BASE.startsWith('http')) return new URL(url, API_BASE).toString();
  return url;
}
