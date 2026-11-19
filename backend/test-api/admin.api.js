// test the admin panel: permissions, user management, the audit log and the lock-out protection
const { describe, test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, stopApp, call, newUser, signIn, ADMIN } = require("./helpers");

describe("admin API", () => {
  let app;
  let admin; // the seeded admin's cookie
  let adminId;
  before(async () => {
    app = await startApp();
    admin = await signIn(app, ADMIN);
    adminId = (await call(app, "GET", "/api/auth/me", { cookie: admin })).json().user.id;
  });
  after(() => stopApp(app));

  test("a regular user gets 403 on every admin endpoint", async () => {
    const { cookie } = await newUser(app);
    for (const url of ["/api/admin/users", "/api/admin/stats", "/api/admin/audit"]) {
      const response = await call(app, "GET", url, { cookie });
      assert.equal(response.statusCode, 403, url);
      assert.equal(response.json().code, "missing_permission");
    }
  });

  test("the admin sees the users with totals, but no sessions", async () => {
    await newUser(app);
    const response = await call(app, "GET", "/api/admin/users", { cookie: admin });
    assert.equal(response.statusCode, 200);
    const users = response.json();
    assert.ok(users.length >= 2);
    assert.ok("hours" in users[0] && "sessions" in users[0]);
    assert.equal(users[0].password, undefined);
  });

  test("system stats cover the last 14 days", async () => {
    const response = await call(app, "GET", "/api/admin/stats", { cookie: admin });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().daily.length, 14);
  });

  test("an admin cannot change their own account here (no lock-out)", async () => {
    const response = await call(app, "PATCH", `/api/admin/users/${adminId}/status`, { cookie: admin, body: { status: "suspended" } });
    assert.equal(response.statusCode, 403);
    assert.equal(response.json().code, "self_action");
  });

  test("a suspended user is stopped at once, and can come back", async () => {
    const target = await newUser(app);
    assert.equal((await call(app, "PATCH", `/api/admin/users/${target.user.id}/status`, { cookie: admin, body: { status: "suspended" } })).statusCode, 200);

    const blocked = await call(app, "GET", "/api/me/state", { cookie: target.cookie });
    assert.equal(blocked.statusCode, 403);
    assert.equal(blocked.json().code, "suspended");
    const login = await call(app, "POST", "/api/auth/login", { body: { email: target.email, password: target.password } });
    assert.equal(login.json().code, "suspended");

    await call(app, "PATCH", `/api/admin/users/${target.user.id}/status`, { cookie: admin, body: { status: "active" } });
    assert.ok(await signIn(app, target));
  });

  test("a promoted user gets the admin endpoints right away", async () => {
    const target = await newUser(app);
    await call(app, "PATCH", `/api/admin/users/${target.user.id}/role`, { cookie: admin, body: { role: "admin" } });
    assert.equal((await call(app, "GET", "/api/admin/users", { cookie: target.cookie })).statusCode, 200);
    await call(app, "PATCH", `/api/admin/users/${target.user.id}/role`, { cookie: admin, body: { role: "user" } });
    assert.equal((await call(app, "GET", "/api/admin/users", { cookie: target.cookie })).statusCode, 403);
  });

  test("an unknown role or status is refused by the schema", async () => {
    const target = await newUser(app);
    assert.equal((await call(app, "PATCH", `/api/admin/users/${target.user.id}/role`, { cookie: admin, body: { role: "superadmin" } })).statusCode, 400);
    assert.equal((await call(app, "PATCH", `/api/admin/users/${target.user.id}/status`, { cookie: admin, body: { status: "banned" } })).statusCode, 400);
  });

  test("deleting a user, and the audit log keeps the record", async () => {
    const target = await newUser(app);
    assert.equal((await call(app, "DELETE", `/api/admin/users/${target.user.id}`, { cookie: admin })).statusCode, 200);
    assert.equal((await call(app, "DELETE", `/api/admin/users/${target.user.id}`, { cookie: admin })).statusCode, 404);
    const audit = (await call(app, "GET", "/api/admin/audit", { cookie: admin })).json();
    assert.ok(audit.some((entry) => entry.action === "delete" && entry.target === target.user.name));
  });

  test("the last active admin cannot delete their own account", async () => {
    const response = await call(app, "DELETE", "/api/me", { cookie: admin, body: { password: ADMIN.password } });
    assert.equal(response.statusCode, 409);
    assert.equal(response.json().code, "last_admin");
  });
});
