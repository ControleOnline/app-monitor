// C3PO admin API client (api-monitor): same origin on the web (/admin is served by the same host as the API).
// The session key lives only in this tab (sessionStorage): closing the tab ends the session.
const KEY = 'c3po.session';
const store = () => (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
let memory = null;

const storage = {
  get: () => memory || store()?.getItem(KEY) || null,
  set: value => {
    memory = value;
    store()?.setItem(KEY, value);
  },
  clear: () => {
    memory = null;
    store()?.removeItem(KEY);
  },
};

export const apiBase = () => {
  const env = process.env.EXPO_PUBLIC_C3PO_API;
  if (env) return env.replace(/\/$/, '');
  return typeof window !== 'undefined' && window.location ? window.location.origin : '';
};

export class ApiError extends Error {
  constructor(status, body) {
    const errors = body && body.errors ? body.errors : null;
    const message = errors
      ? Object.values(errors).flat().join(' ')
      : (body && (body.detail || body.message || body.error)) || `Erro ${status}`;
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

export async function request(method, path, body) {
  const headers = {Accept: 'application/json'};
  const key = storage.get();
  if (key) headers['API-KEY'] = key;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(apiBase() + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = {message: text.slice(0, 200)};
  }
  if (!response.ok) {
    if (response.status === 401) storage.clear();
    throw new ApiError(response.status, data);
  }
  return data;
}

export const api = {
  get: path => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  del: path => request('DELETE', path),
  hasSession: () => !!storage.get(),
  async login(username, password) {
    storage.clear();
    const data = await request('POST', '/token', {username, password});
    if (!data || !data.api_key || data.active !== 1) throw new ApiError(403, {message: 'Usuário inativo ou sem acesso.'});
    storage.set(data.api_key);
    return data;
  },
  logout: () => storage.clear(),
};
