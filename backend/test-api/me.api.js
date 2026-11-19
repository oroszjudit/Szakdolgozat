// test the signed-in user's own data: state, profile, settings, subjects, timer, cat, password, deletion
const { describe, test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, stopApp, call, newUser, signIn, knex } = require("./helpers");

describe("me API", () => {
  let app;
  before(async () => {
    app = await startApp();
  });
  after(() => stopApp(app));

  test("a new account starts with the defaults", async () => {
    const { cookie } = await newUser(app);
    const response = await call(app, "GET", "/api/me/state", { cookie });
    assert.equal(response.statusCode, 200);
    const state = response.json();
    assert.deepEqual(state.subjects, ["Mathematics", "Computer Science", "Statistics"]);
    assert.equal(state.catName, "Kuglóf");
    assert.equal(state.settings.themeId, "neon");
    assert.equal(state.settings.onboarded, false);
    assert.deepEqual(Object.keys(state.settings.preferences).sort(), ["chime", "late", "long", "notify", "purr", "quiet"]);
    assert.deepEqual(state.sessions, []);
    assert.equal(state.progress.treats, 0);
  });

  test("the profile name follows the same rule as at sign-up", async () => {
    const { cookie } = await newUser(app);
    const ok = await call(app, "PATCH", "/api/me/profile", { cookie, body: { name: "Új Név", major: "Matek" } });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.json().user.name, "Új Név");
    const bad = await call(app, "PATCH", "/api/me/profile", { cookie, body: { name: "!" } });
    assert.equal(bad.json().code, "invalid_name");
  });

  test("settings: each field is checked, only the sent ones change", async () => {
    const { cookie } = await newUser(app);
    const ok = await call(app, "PATCH", "/api/me/settings", { cookie, body: { rhythm: "deep", preferences: { chime: false } } });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.json().settings.rhythm, "deep");
    assert.equal(ok.json().settings.preferences.chime, false);
    assert.equal(ok.json().settings.preferences.late, true); // untouched

    assert.equal((await call(app, "PATCH", "/api/me/settings", { cookie, body: { rhythm: "turbo" } })).json().code, "invalid_rhythm");
    assert.equal((await call(app, "PATCH", "/api/me/settings", { cookie, body: { preferences: { master: true } } })).json().code, "invalid_preferences");
    assert.equal((await call(app, "PATCH", "/api/me/settings", { cookie, body: { timezone: "Mars/Base" } })).json().code, "invalid_timezone");
  });

  test("a free theme can be chosen, a locked one cannot", async () => {
    const { cookie } = await newUser(app);
    assert.equal((await call(app, "PATCH", "/api/me/settings", { cookie, body: { themeId: "sze" } })).statusCode, 200);
    const locked = await call(app, "PATCH", "/api/me/settings", { cookie, body: { themeId: "koi" } });
    assert.equal(locked.statusCode, 403);
    assert.equal(locked.json().code, "theme_locked");
  });

  test("an item cannot be worn before enough study time", async () => {
    const { cookie } = await newUser(app);
    const response = await call(app, "PATCH", "/api/me/settings", { cookie, body: { equipped: { neck: { id: "bow", color: "rose" } } } });
    assert.equal(response.statusCode, 403);
    assert.equal(response.json().code, "item_locked");
  });

  test("subjects: the whole list is replaced, duplicates are refused", async () => {
    const { cookie } = await newUser(app);
    const ok = await call(app, "PUT", "/api/me/subjects", { cookie, body: { subjects: ["Thesis", "Fizika"] } });
    assert.deepEqual(ok.json().subjects, ["Thesis", "Fizika"]);
    const dup = await call(app, "PUT", "/api/me/subjects", { cookie, body: { subjects: ["Fizika", "Fizika"] } });
    assert.equal(dup.statusCode, 409);
    assert.equal(dup.json().code, "duplicate_subject");
  });

  test("custom timer: saved inside the limits, removed with the rhythm going back", async () => {
    const { cookie } = await newUser(app);
    assert.equal((await call(app, "PUT", "/api/me/custom-timer", { cookie, body: { focus: 200, break: 5 } })).json().code, "invalid_timer");
    const ok = await call(app, "PUT", "/api/me/custom-timer", { cookie, body: { focus: 30, break: 5 } });
    assert.deepEqual(ok.json().customTimer, { focus: 30, break: 5 });
    await call(app, "PATCH", "/api/me/settings", { cookie, body: { rhythm: "custom" } });
    await call(app, "DELETE", "/api/me/custom-timer", { cookie });
    const state = (await call(app, "GET", "/api/me/state", { cookie })).json();
    assert.equal(state.customTimer, null);
    assert.equal(state.settings.rhythm, "classic");
  });

  test("the cat can be renamed, and cannot be fed from an empty pantry", async () => {
    const { cookie } = await newUser(app);
    assert.equal((await call(app, "PATCH", "/api/me/cat", { cookie, body: { name: "Mirci" } })).json().catName, "Mirci");
    const feed = await call(app, "POST", "/api/me/cat/feed", { cookie });
    assert.equal(feed.statusCode, 409);
    assert.equal(feed.json().code, "pantry_empty");
  });

  test("password change: a wrong current password is 403, not a sign-out", async () => {
    const account = await newUser(app);
    const wrong = await call(app, "PUT", "/api/me/password", { cookie: account.cookie, body: { currentPassword: "wrongpass1", newPassword: "ujjelszo123" } });
    assert.equal(wrong.statusCode, 403);
    assert.equal(wrong.json().code, "wrong_password");

    const ok = await call(app, "PUT", "/api/me/password", { cookie: account.cookie, body: { currentPassword: account.password, newPassword: "ujjelszo123" } });
    assert.equal(ok.statusCode, 200);
    assert.ok(await signIn(app, { email: account.email, password: "ujjelszo123" }), "the new password works");
  });

  test("the password is never written into the log", async () => {
    const rows = await knex("user_log").whereNotNull("password");
    assert.equal(rows.length, 0);
  });

  test("deleting the own account removes all of its data", async () => {
    const account = await newUser(app);
    const wrong = await call(app, "DELETE", "/api/me", { cookie: account.cookie, body: { password: "wrongpass1" } });
    assert.equal(wrong.statusCode, 403);

    const ok = await call(app, "DELETE", "/api/me", { cookie: account.cookie, body: { password: account.password } });
    assert.equal(ok.statusCode, 200);
    assert.equal(await knex("users").where({ email: account.email }).first(), undefined);
    assert.equal(await knex("cat").where({ user_id: account.user.id }).first(), undefined); // cascade
    assert.equal((await call(app, "GET", "/api/me/state", { cookie: account.cookie })).statusCode, 401);
  });
});
