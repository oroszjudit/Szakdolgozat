// configure the database for the knex CLI (migrate, seed) and for db.js
require("dotenv").config();

// use one connection string on a hosted database (e.g. Neon, always over SSL),
// and the separate DATABASE_* values on a local PostgreSQL
const connection = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, ssl: true }
  : {
      host: process.env.DATABASE_HOST || "localhost",
      port: Number(process.env.DATABASE_PORT) || 5432,
      database: process.env.DATABASE_NAME || "szakdolgozat",
      user: process.env.DATABASE_USER || "postgres",
      password: process.env.DATABASE_PASSWORD || "password",
    };

const databaseConfig = {
  client: "pg",
  connection,
  pool: { min: 0, max: 10 },
  migrations: {
    directory: "./dbmigrations",
    tableName: "knex_migrations",
  },
  seeds: {
    directory: "./seeds",
  },
};

// use the same settings everywhere, the values come from .env
module.exports = {
  development: databaseConfig,
  staging: databaseConfig,
  production: databaseConfig,
};
