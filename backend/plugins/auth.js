// sign users in with a JWT kept in an httpOnly cookie:
//  - httpOnly: page scripts cannot read the token, so an XSS bug cannot steal it
//  - sameSite=lax: the browser does not send it with cross-site POSTs (CSRF)
//  - secure in production: only over HTTPS
//
// the token only holds the user id; every request loads the user again, so a
// suspended or deleted account, or a role change, takes effect immediately
const fp = require("fastify-plugin");
const knex = require("../db");
const { unauthorized, forbidden } = require("../lib/errors");

const COOKIE_NAME = "catslock_token";
const SHORT_SESSION = 12 * 60 * 60; // seconds, "Keep me signed in" off
const LONG_SESSION = 30 * 24 * 60 * 60; // seconds, "Keep me signed in" on
const ACTIVE_UPDATE_MS = 5 * 60 * 1000; // write last_active_at at most every 5 minutes

async function loadUser(user_id) {
  return knex("users")
    .join("role", "users.role_id", "role.role_id")
    .where("users.user_id", user_id)
    .first("users.user_id", "users.username", "users.email", "users.major", "users.status", "users.role_id", "users.last_active_at", "role.role_name");
}

async function authPlugin(fastify) {
  // refuse to start in production without a real secret
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set (32+ characters) in production");
    fastify.log.warn("JWT_SECRET is missing or short – fine for development, never for production");
  }

  await fastify.register(require("@fastify/cookie"));
  await fastify.register(require("@fastify/jwt"), {
    secret: secret || "dev-only-secret-change-me-dev-only-secret",
    cookie: { cookieName: COOKIE_NAME, signed: false },
  });

  // sign the user in: create the token and set the cookie
  fastify.decorateReply("setAuthCookie", async function (user_id, remember) {
    const lifetime = remember ? LONG_SESSION : SHORT_SESSION;
    const token = await this.jwtSign({ user_id }, { expiresIn: lifetime });
    this.setCookie(COOKIE_NAME, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      // without maxAge the browser deletes the cookie when it closes
      ...(remember ? { maxAge: lifetime } : {}),
    });
    // return nothing on purpose: a Fastify reply is "thenable", so returning it here
    // would make `await reply.setAuthCookie()` wait for the response to be sent,
    // which never happens, and the request would hang
  });

  // sign the user out
  fastify.decorateReply("clearAuthCookie", function () {
    this.clearCookie(COOKIE_NAME, { path: "/" });
  });

  // check every protected request: 401 if not signed in, 403 if suspended; set request.currentUser
  fastify.decorate("authenticate", async function (request, reply) {
    let payload;
    try {
      payload = await request.jwtVerify();
    } catch {
      throw unauthorized();
    }
    const user = await loadUser(payload.user_id);
    if (!user) {
      reply.clearAuthCookie();
      throw unauthorized("account_missing", "This account no longer exists");
    }
    if (user.status === "suspended") {
      reply.clearAuthCookie();
      throw forbidden("suspended", "This account is suspended");
    }
    request.currentUser = user;

    if (Date.now() - new Date(user.last_active_at).getTime() > ACTIVE_UPDATE_MS) {
      await knex("users").where({ user_id: user.user_id }).update({ last_active_at: knex.fn.now() });
    }
  });

  // build a check that the signed-in user's role has this permission
  fastify.decorate("requirePermission", function (permissionName) {
    return async function (request) {
      const allowed = await knex("role_permission")
        .join("permission", "role_permission.permission_id", "permission.permission_id")
        .where({ "role_permission.role_id": request.currentUser.role_id, "permission.permission_name": permissionName })
        .first("permission.permission_id");
      if (!allowed) throw forbidden("missing_permission", `Missing permission: ${permissionName}`);
    };
  });
}

// fastify-plugin: make the decorators visible to every route, not just inside this plugin
module.exports = fp(authPlugin, { name: "auth" });
