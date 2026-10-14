import axios from 'axios';

export const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 20000,
  // Required by the API's CSRF guard for state-changing requests.
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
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
      if (status === 401 && !err.config.url.includes('/auth/')) window.dispatchEvent(new Event('auth:expired'));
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
export const post = async (url, body) => (await api.post(url, body)).data.data;
export const patch = async (url, body) => (await api.patch(url, body)).data.data;
export const put = async (url, body) => (await api.put(url, body)).data.data;
export const del = async (url) => (await api.delete(url)).data?.data;

export async function upload(file, folder) {
  const form = new FormData();
  form.append('file', file);
  const res = await api.post('/uploads/image', form, { params: { folder }, headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data.data;
}

/** Download a CSV export using the session cookie. */
export async function downloadCSV(url, params, filename) {
  const res = await api.get(url, { params: clean({ ...params, format: 'csv' }), responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = Object.assign(document.createElement('a'), { href, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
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
