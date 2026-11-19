// sign up, sign in, and the user as the frontend sees it
const knex = require("../db");
const { createAccount } = require("../lib/accounts");
const { verifyPassword, isStrongPassword, DUMMY_HASH } = require("../lib/password");
const { createLimiter } = require("../lib/rateLimit");
const { NAME_RE } = require("../lib/catalog");
const { badRequest, unauthorized, forbidden, conflict, tooMany } = require("../lib/errors");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// pause sign-in after 5 failed attempts per email+IP within 15 minutes
const loginLimiter = createLimiter({ max: 5, windowMs: 15 * 60 * 1000 });

// shape the user the way the frontend expects it
const toPublicUser = (u) => ({
  id: u.user_id,
  name: u.username,
  email: u.email,
  major: u.major || "",
  role: u.role_name,
});

async function loadPublicUser(db, user_id) {
  const u = await db("users")
    .join("role", "users.role_id", "role.role_id")
    .where("users.user_id", user_id)
    .first("users.user_id", "users.username", "users.email", "users.major", "role.role_name");
  return u ? toPublicUser(u) : null;
}

// return the signed-in user (GET /auth/me)
const currentUser = (user_id) => loadPublicUser(knex, user_id);

async function register({ name, email, password, major, timezone }) {
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanMajor = String(major || "").trim();

  if (!NAME_RE.test(cleanName)) throw badRequest("invalid_name");
  if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) throw badRequest("invalid_email");
  if (!isStrongPassword(password)) throw badRequest("weak_password");
  if (cleanMajor.length > 60) throw badRequest("invalid_major");

  const taken = await knex("users").where({ email: cleanEmail }).first("user_id");
  if (taken) throw conflict("email_taken", "This email is already registered");

  const user_id = await knex.transaction((trx) =>
    createAccount(trx, { name: cleanName, email: cleanEmail, password, major: cleanMajor, timezone }, "user")
  );
  return loadPublicUser(knex, user_id);
}

async function login({ email, password }, { ip, userAgent }) {
  const cleanEmail = String(email || "").trim().toLowerCase();
  const limitKey = `${ip}|${cleanEmail}`;
  if (loginLimiter.isBlocked(limitKey)) throw tooMany();

  const user = await knex("users").where({ email: cleanEmail }).first("user_id", "password", "status");
  // check against a dummy hash when the email is unknown, so both cases take the same time
  const ok = await verifyPassword(String(password || ""), user ? user.password : DUMMY_HASH);

  // log every attempt, the failed ones too
  await knex("login_logs").insert({
    user_id: user ? user.user_id : null,
    success: Boolean(user && ok),
    ip: ip ? String(ip).slice(0, 64) : null,
    user_agent: userAgent ? String(userAgent).slice(0, 255) : null,
  });

  if (!user || !ok) {
    loginLimiter.fail(limitKey);
    // give the same answer for "no such email" and "wrong password", so it does not reveal who is registered
    throw unauthorized("invalid_credentials", "Wrong email or password");
  }
  if (user.status === "suspended") throw forbidden("suspended", "This account is suspended");

  loginLimiter.reset(limitKey);
  await knex("users").where({ user_id: user.user_id }).update({ last_active_at: knex.fn.now() });
  return loadPublicUser(knex, user.user_id);
}

module.exports = { register, login, currentUser, loadPublicUser };
