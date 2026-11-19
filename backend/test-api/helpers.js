// prepare the API tests: a separate test database, a fresh schema, the app without a real port
//
// the tests send real HTTP requests to the app (fastify.inject) and the app writes into a real
// PostgreSQL database, so everything is checked together: routes, validation, controllers, SQL

// use the test database, never the real one (set before anything reads the settings)
process.env.DATABASE_NAME = process.env.TEST_DATABASE_NAME || "catslock_test";
process.env.NODE_ENV = "test";
process.env.ADMIN_NAME = "Admin";
process.env.ADMIN_EMAIL = "admin@catslock.test";
process.env.ADMIN_PASSWORD = "Admin12345";

const knex = require("../db");
const { buildServer } = require("../index");

// refuse to wipe a database whose name does not say it is for tests
if (!process.env.DATABASE_NAME.endsWith("_test")) {
  throw new Error(`The API tests empty the database, so its name must end with "_test" (got "${process.env.DATABASE_NAME}")`);
}

const ADMIN = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD };

// start every test file from an empty database: drop all tables, create them again, seed roles and the admin
async function startApp() {
  await knex.migrate.rollback(undefined, true);
  await knex.migrate.latest();
  await knex.seed.run();
  const app = buildServer();
  await app.ready();
  return app;
}

async function stopApp(app) {
  await app.close();
  await knex.destroy();
}

// read the sign-in cookie from a response, ready to send back in the "cookie" header
function cookieOf(response) {
  const header = [].concat(response.headers["set-cookie"] || []).find((c) => c.startsWith("catslock_token="));
  return header ? header.split(";")[0] : null;
}

// send a request, optionally signed in with a cookie
function call(app, method, url, { body, cookie } = {}) {
  return app.inject({ method, url, payload: body, headers: cookie ? { cookie } : {} });
}

// make a new account and return its cookie (each test can have its own user)
let counter = 0;
async function newUser(app, overrides = {}) {
  counter += 1;
  const body = { name: `Tester ${counter}`, email: `tester${counter}@catslock.test`, password: "macska123", ...overrides };
  const response = await call(app, "POST", "/api/auth/register", { body });
  if (response.statusCode !== 201) throw new Error(`register failed: ${response.statusCode} ${response.body}`);
  return { cookie: cookieOf(response), user: response.json().user, email: body.email, password: body.password };
}

async function signIn(app, { email, password }) {
  const response = await call(app, "POST", "/api/auth/login", { body: { email, password } });
  return cookieOf(response);
}

module.exports = { knex, ADMIN, startApp, stopApp, cookieOf, call, newUser, signIn };
