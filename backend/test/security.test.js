// test the password hashing, the password rules, the rate limiter and the error helpers
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { hashPassword, verifyPassword, isStrongPassword, DUMMY_HASH } = require("../lib/password");
const { createLimiter } = require("../lib/rateLimit");
const { HttpError, badRequest, unauthorized, forbidden, conflict, tooMany } = require("../lib/errors");

test("a hashed password verifies, a wrong one does not", async () => {
  const stored = await hashPassword("macska123");
  assert.match(stored, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(await verifyPassword("macska123", stored), true);
  assert.equal(await verifyPassword("macska124", stored), false);
});

test("the same password gets a different hash every time (random salt)", async () => {
  assert.notEqual(await hashPassword("macska123"), await hashPassword("macska123"));
});

test("broken or dummy stored values never verify", async () => {
  assert.equal(await verifyPassword("anything", DUMMY_HASH), false);
  assert.equal(await verifyPassword("anything", "plain-text"), false);
  assert.equal(await verifyPassword("anything", null), false);
});

test("isStrongPassword: 8+ characters, letters and numbers, not common", () => {
  assert.equal(isStrongPassword("macska123"), true);
  assert.equal(isStrongPassword("mac123"), false); // too short
  assert.equal(isStrongPassword("macskamacska"), false); // no number
  assert.equal(isStrongPassword("12345678"), false); // no letter
  assert.equal(isStrongPassword("Password1"), false); // common
  assert.equal(isStrongPassword(undefined), false);
});

test("the limiter blocks after max failures and forgets after a reset", () => {
  const limiter = createLimiter({ max: 3, windowMs: 60_000 });
  limiter.fail("ip|a@b.hu");
  limiter.fail("ip|a@b.hu");
  assert.equal(limiter.isBlocked("ip|a@b.hu"), false);
  limiter.fail("ip|a@b.hu");
  assert.equal(limiter.isBlocked("ip|a@b.hu"), true);
  assert.equal(limiter.isBlocked("ip|other@b.hu"), false); // other keys are not affected
  limiter.reset("ip|a@b.hu");
  assert.equal(limiter.isBlocked("ip|a@b.hu"), false);
});

test("old failures fall out of the window", async () => {
  const limiter = createLimiter({ max: 1, windowMs: 30 });
  limiter.fail("k");
  assert.equal(limiter.isBlocked("k"), true);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(limiter.isBlocked("k"), false);
});

test("the error helpers carry the right status and code", () => {
  const cases = [
    [badRequest("invalid_name"), 400, "invalid_name"],
    [unauthorized(), 401, "unauthorized"],
    [forbidden("wrong_password"), 403, "wrong_password"],
    [conflict("email_taken"), 409, "email_taken"],
    [tooMany(), 429, "too_many_requests"],
  ];
  for (const [error, status, code] of cases) {
    assert.ok(error instanceof HttpError);
    assert.equal(error.statusCode, status);
    assert.equal(error.code, code);
  }
});
