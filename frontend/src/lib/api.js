// connect the frontend to the backend (the only place that does)
//
// - every call is a fetch() to /api/... with credentials: 'include', so the
//   browser sends the httpOnly sign-in cookie; the page never sees the token
// - in development Vite proxies /api to the backend (see vite.config.js), so
//   the frontend and the API share one origin; VITE_API_URL can point
//   somewhere else (then the backend needs FRONTEND_URL for CORS)
// - errors become an ApiError with the server's `code`; components turn the
//   code into a translated text with errorText()
//
// hiding pages in the UI is only for convenience: the server
// checks the sign-in and the permissions on every request

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}

let onUnauthorized = null;
// let App.jsx decide what happens when the sign-in expires mid-use (401)
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function request(method, path, body, { expect401 = false } = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', 'Network error');
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new ApiError(response.status, data?.code || (response.status >= 500 ? 'server_error' : 'default'), data?.message);
    if (response.status === 401 && !expect401 && onUnauthorized) onUnauthorized(error);
    throw error;
  }
  return data;
}

// translate an error: api.error.<code>, or a general message
export function errorText(error, t) {
  const code = error?.code || 'default';
  const text = t(`api.error.${code}`);
  return text === `api.error.${code}` ? t('api.error.default') : text;
}

export const browserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

// ---------- Sign-in ----------

export const register = ({ name, email, password, major }) =>
  request('POST', '/auth/register', { name, email, password, major, timezone: browserTimezone() }, { expect401: true });

export const login = ({ email, password, remember }) => request('POST', '/auth/login', { email, password, remember: !!remember }, { expect401: true });

export const logout = () => request('POST', '/auth/logout', undefined, { expect401: true });

// ---------- The signed-in user's data ----------

// load everything after sign-in: { user, settings, subjects, customTimer, catName, sessions, feeds, progress }
export const getState = ({ quiet = false } = {}) => request('GET', '/me/state', undefined, { expect401: quiet });

export const updateProfile = ({ name, major }) => request('PATCH', '/me/profile', { name, major });

// change any of: rhythm, prefs, preferences, themeId, equipped, timezone, onboarded
export const updateSettings = changes => request('PATCH', '/me/settings', changes);

export const setSubjects = subjects => request('PUT', '/me/subjects', { subjects });

export const setCustomTimer = ({ focus, break: rest }) => request('PUT', '/me/custom-timer', { focus, break: rest });

export const deleteCustomTimer = () => request('DELETE', '/me/custom-timer');

export const renameCat = name => request('PATCH', '/me/cat', { name });

// change the cat's fur colour (an unlocked one)
export const setCatFur = fur => request('PATCH', '/me/cat', { fur });

export const feedCat = () => request('POST', '/me/cat/feed', {});

// change the password; a wrong current one is an ApiError with code 'wrong_password' (403, so it does not sign out)
export const changePassword = ({ currentPassword, newPassword }) => request('PUT', '/me/password', { currentPassword, newPassword });

// delete the own account and all of its data; the server also clears the sign-in cookie
export const deleteAccount = password => request('DELETE', '/me', { password });


// ---------- Sessions (each answer also has `progress`) ----------

export const createSession = ({ subject, seconds, mode, breakMinutes }) => request('POST', '/sessions', { subject, seconds, mode, breakMinutes });

export const updateSession = (id, { subject, seconds }) => request('PATCH', `/sessions/${id}`, { subject, seconds });

export const deleteSession = id => request('DELETE', `/sessions/${id}`);

export const restoreSession = id => request('POST', `/sessions/${id}/restore`, {});

// ---------- Admin ----------

export const listUsers = () => request('GET', '/admin/users');

// load the system-wide, aggregated numbers (no personal data)
export const getSystemStats = () => request('GET', '/admin/stats');

export const getAuditLog = () => request('GET', '/admin/audit');

export const setUserRole = (userId, role) => request('PATCH', `/admin/users/${userId}/role`, { role });

export const setUserStatus = (userId, status) => request('PATCH', `/admin/users/${userId}/status`, { status });

export const deleteUser = userId => request('DELETE', `/admin/users/${userId}`);