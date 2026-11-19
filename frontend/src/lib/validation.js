// keep the form rules in one place; the server checks the same rules
// (backend/lib/catalog.js, backend/lib/password.js)

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// accept 2–30 characters: letters (any language), numbers, spaces and hyphens
export const NAME_RE = /^[\p{L}\p{N} -]{2,30}$/u;

export const NAME_MAX = 30;
export const MAJOR_MAX = 60;
export const CAT_NAME_MAX = 20;
export const SUBJECT_MAX = 40;
export const PASSWORD_MAX = 128;

// reject the most common passwords even if they pass the other rules
const COMMON_PASSWORDS = ['password', 'password1', '12345678', '123456789', 'qwerty123', 'qwertyuiop', 'iloveyou', 'catslock', 'abc12345', '11111111'];

// check each password rule on its own, so the sign-up form can tick them off one by one
export function passwordChecks(password) {
  const longEnough = password.length >= 8;
  const lettersAndNumbers = /[A-Za-z]/.test(password) && /\d/.test(password);
  const notCommon = !COMMON_PASSWORDS.includes(password.toLowerCase());
  return { longEnough, lettersAndNumbers, notCommon, ok: longEnough && lettersAndNumbers && notCommon };
}

export const isStrongPassword = password => passwordChecks(password).ok;
