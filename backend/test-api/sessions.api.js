// test the study sessions: saving, fixing, soft delete and undo, and the progress they bring
const { describe, test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { startApp, stopApp, call, newUser, knex } = require("./helpers");

const pomodoro = { subject: "Thesis", seconds: 25 * 60, mode: "Pomodoro", breakMinutes: 5 };

describe("sessions API", () => {
  let app;
  before(async () => {
    app = await startApp();
  });
  after(() => stopApp(app));

  test("a finished session is saved and brings a fish and the first achievement", async () => {
    const { cookie } = await newUser(app);
    const response = await call(app, "POST", "/api/sessions", { cookie, body: pomodoro });
    assert.equal(response.statusCode, 201);
    const { session, progress } = response.json();
    assert.equal(session.subject, "Thesis");
    assert.equal(session.seconds, 1500);
    assert.ok(progress.treats >= 1); // 1 on a weekday, 1 (and a bit) at the weekend
    assert.ok(progress.newlyUnlocked.includes("first-bond"));
    assert.ok(progress.unlockedThemes.includes("fig"));
  });

  test("the session's end time is the server's clock", async () => {
    const { cookie } = await newUser(app);
    const before = Date.now();
    const { session } = (await call(app, "POST", "/api/sessions", { cookie, body: pomodoro })).json();
    assert.ok(Math.abs(Date.parse(session.endedAt) - before) < 60_000);
  });

  test("too short, too long and unknown modes are refused", async () => {
    const { cookie } = await newUser(app);
    const cases = [
      [{ ...pomodoro, seconds: 59 }, "invalid_seconds"],
      [{ ...pomodoro, seconds: 13 * 3600 }, "invalid_seconds"],
      [{ ...pomodoro, mode: "Turbo" }, "invalid_mode"],
      [{ ...pomodoro, subject: "   " }, "invalid_subject"],
    ];
    for (const [body, code] of cases) {
      const response = await call(app, "POST", "/api/sessions", { cookie, body });
      assert.equal(response.statusCode, 400, code);
      assert.equal(response.json().code, code);
    }
  });

  test("the earned fish can be fed to the cat, then the pantry is empty", async () => {
    const { cookie } = await newUser(app);
    await call(app, "POST", "/api/sessions", { cookie, body: { ...pomodoro, seconds: 25 * 60 } });
    const treats = (await call(app, "GET", "/api/me/state", { cookie })).json().progress.treats;
    for (let i = 0; i < treats; i++) assert.equal((await call(app, "POST", "/api/me/cat/feed", { cookie })).statusCode, 200);
    assert.equal((await call(app, "POST", "/api/me/cat/feed", { cookie })).json().code, "pantry_empty");
  });

  test("at most 5 feeds a day, even with fish left", async () => {
    const { cookie } = await newUser(app);
    await call(app, "POST", "/api/sessions", { cookie, body: { ...pomodoro, seconds: 4 * 3600 } }); // 9+ fish
    for (let i = 0; i < 5; i++) assert.equal((await call(app, "POST", "/api/me/cat/feed", { cookie })).statusCode, 200);
    const sixth = await call(app, "POST", "/api/me/cat/feed", { cookie });
    assert.equal(sixth.statusCode, 409);
    assert.equal(sixth.json().code, "full_today");
  });

  test("a session can be fixed, and the change is logged", async () => {
    const { cookie } = await newUser(app);
    const { session } = (await call(app, "POST", "/api/sessions", { cookie, body: pomodoro })).json();
    const response = await call(app, "PATCH", `/api/sessions/${session.id}`, { cookie, body: { subject: "Statistics", seconds: 30 * 60 } });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().session.subject, "Statistics");
    const log = await knex("study_logs").where({ session_id: session.id, event_type: "updated" }).first();
    assert.equal(log.details.before.subject, "Thesis");
  });

  test("another user's session cannot be touched (404)", async () => {
    const owner = await newUser(app);
    const stranger = await newUser(app);
    const { session } = (await call(app, "POST", "/api/sessions", { cookie: owner.cookie, body: pomodoro })).json();
    assert.equal((await call(app, "PATCH", `/api/sessions/${session.id}`, { cookie: stranger.cookie, body: { seconds: 60 * 60 } })).statusCode, 404);
    assert.equal((await call(app, "DELETE", `/api/sessions/${session.id}`, { cookie: stranger.cookie })).statusCode, 404);
  });

  test("delete takes the achievement back, undo brings both back", async () => {
    const { cookie } = await newUser(app);
    const { session } = (await call(app, "POST", "/api/sessions", { cookie, body: pomodoro })).json();

    const deleted = await call(app, "DELETE", `/api/sessions/${session.id}`, { cookie });
    assert.equal(deleted.statusCode, 200);
    assert.ok(!deleted.json().progress.achievements.includes("first-bond"));
    assert.equal(deleted.json().progress.treats, 0);
    assert.ok(await knex("study_sessions").where({ session_id: session.id }).whereNotNull("deleted_at").first(), "soft delete: the row stays");

    const restored = await call(app, "POST", `/api/sessions/${session.id}/restore`, { cookie });
    assert.equal(restored.statusCode, 200);
    assert.ok(restored.json().progress.achievements.includes("first-bond"));
  });

  test("a theme whose achievement is lost falls back to the default", async () => {
    const { cookie } = await newUser(app);
    const { session } = (await call(app, "POST", "/api/sessions", { cookie, body: pomodoro })).json();
    assert.equal((await call(app, "PATCH", "/api/me/settings", { cookie, body: { themeId: "fig" } })).statusCode, 200);
    const deleted = await call(app, "DELETE", `/api/sessions/${session.id}`, { cookie });
    assert.equal(deleted.json().progress.themeId, "neon");
  });

  test("an id that is not a number is refused by the schema", async () => {
    const { cookie } = await newUser(app);
    const response = await call(app, "DELETE", "/api/sessions/abc", { cookie });
    assert.equal(response.statusCode, 400);
    assert.equal(response.json().code, "validation");
  });
});
