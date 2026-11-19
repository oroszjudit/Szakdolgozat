// test sign-up, sign-in and sign-out through the real API
const { describe, test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, stopApp, call, cookieOf, newUser } = require("./helpers");

describe("auth API", () => {
  let app;
  before(async () => {
    app = await startApp();
  });
  after(() => stopApp(app));

  test("GET /api/health answers when the server and the database are up", async () => {
    const response = await call(app, "GET", "/api/health");
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), { ok: true });
  });

  test("register creates the account and signs it in", async () => {
    const body = { name: "Kovács Anna", email: "Anna@Catslock.test", password: "macska123", major: "Informatika" };
    const response = await call(app, "POST", "/api/auth/register", { body });
    assert.equal(response.statusCode, 201);
    assert.ok(cookieOf(response), "a sign-in cookie is set");
    const { user } = response.json();
    assert.equal(user.email, "anna@catslock.test"); // stored in lower case
    assert.equal(user.role, "user");
    assert.equal(user.password, undefined); // the hash never leaves the server
  });

  test("register refuses an email that is taken (any letter case)", async () => {
    const response = await call(app, "POST", "/api/auth/register", { body: { name: "Anna", email: "ANNA@catslock.test", password: "macska123" } });
    assert.equal(response.statusCode, 409);
    assert.equal(response.json().code, "email_taken");
  });

  test("register checks the name, the email and the password", async () => {
    const cases = [
      [{ name: "A", email: "a1@catslock.test", password: "macska123" }, "invalid_name"],
      [{ name: "Anna", email: "not-an-email", password: "macska123" }, "invalid_email"],
      [{ name: "Anna", email: "a2@catslock.test", password: "short1" }, "weak_password"],
      [{ name: "Anna", email: "a3@catslock.test", password: "password1" }, "weak_password"],
    ];
    for (const [body, code] of cases) {
      const response = await call(app, "POST", "/api/auth/register", { body });
      assert.equal(response.statusCode, 400, code);
      assert.equal(response.json().code, code);
    }
  });

  test("nobody can sign up as an admin by sending an extra field", async () => {
    // Fastify drops the fields the schema does not list (additionalProperties: false)
    const body = { name: "Anna", email: "a4@catslock.test", password: "macska123", role: "admin" };
    const response = await call(app, "POST", "/api/auth/register", { body });
    assert.equal(response.statusCode, 201);
    assert.equal(response.json().user.role, "user");
  });

  test("a wrong type is refused by the schema", async () => {
    const response = await call(app, "POST", "/api/auth/login", { body: { email: { address: "a@b.hu" }, password: "macska123" } });
    assert.equal(response.statusCode, 400);
    assert.equal(response.json().code, "validation");
  });

  test("login: wrong password and unknown email get the same answer", async () => {
    const { email } = await newUser(app);
    const wrong = await call(app, "POST", "/api/auth/login", { body: { email, password: "wrongpass1" } });
    const unknown = await call(app, "POST", "/api/auth/login", { body: { email: "nobody@catslock.test", password: "wrongpass1" } });
    assert.equal(wrong.statusCode, 401);
    assert.equal(unknown.statusCode, 401);
    assert.deepEqual(wrong.json(), unknown.json());
  });

  test("login with the right password signs in, /auth/me shows who it is", async () => {
    const { email, password } = await newUser(app);
    const login = await call(app, "POST", "/api/auth/login", { body: { email, password } });
    assert.equal(login.statusCode, 200);
    const me = await call(app, "GET", "/api/auth/me", { cookie: cookieOf(login) });
    assert.equal(me.statusCode, 200);
    assert.equal(me.json().user.email, email);
  });

  test("without a cookie, or with a forged one, the user is not signed in", async () => {
    assert.equal((await call(app, "GET", "/api/auth/me")).statusCode, 401);
    assert.equal((await call(app, "GET", "/api/me/state", { cookie: "catslock_token=forged.token.value" })).statusCode, 401);
  });

  test("logout clears the cookie", async () => {
    const response = await call(app, "POST", "/api/auth/logout");
    assert.equal(response.statusCode, 200);
    const cleared = [].concat(response.headers["set-cookie"]).find((c) => c.startsWith("catslock_token="));
    assert.match(cleared, /catslock_token=;/);
  });

  test("after 5 failed sign-ins the same email is paused (429)", async () => {
    const { email } = await newUser(app);
    for (let i = 0; i < 5; i++) {
      assert.equal((await call(app, "POST", "/api/auth/login", { body: { email, password: "wrongpass1" } })).statusCode, 401);
    }
    const blocked = await call(app, "POST", "/api/auth/login", { body: { email, password: "macska123" } });
    assert.equal(blocked.statusCode, 429);
    assert.equal(blocked.json().code, "too_many_requests");
  });

  test("an unknown route gets a 404 in the same error format", async () => {
    const response = await call(app, "GET", "/api/nothing-here");
    assert.equal(response.statusCode, 404);
    assert.equal(response.json().code, "not_found");
  });
});
