// start the backend for the Cypress tests: on the empty test database, never on the real one
//
// every start empties the test database, creates the tables again and seeds the roles and
// a known admin, so every E2E run begins from the same state

// use the test database and a known admin (set before anything reads the settings)
process.env.DATABASE_NAME = process.env.TEST_DATABASE_NAME || "catslock_test";
process.env.ADMIN_NAME = "Admin";
process.env.ADMIN_EMAIL = "admin@catslock.test";
process.env.ADMIN_PASSWORD = "Admin12345";

const knex = require("../db");
const { buildServer } = require("../index");

// refuse to empty a database whose name does not say it is for tests
if (!process.env.DATABASE_NAME.endsWith("_test")) {
  throw new Error(`dev:test empties the database, so its name must end with "_test" (got "${process.env.DATABASE_NAME}")`);
}

async function main() {
  await knex.migrate.rollback(undefined, true);
  await knex.migrate.latest();
  await knex.seed.run();
  const fastify = buildServer();
  await fastify.listen({ port: Number(process.env.PORT) || 3000, host: process.env.HOST || "0.0.0.0" });
  fastify.log.info(`test backend ready on the "${process.env.DATABASE_NAME}" database`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
