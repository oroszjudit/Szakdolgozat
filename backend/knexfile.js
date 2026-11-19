// configure the database for the knex CLI (migrate, seed) and for db.js
require("dotenv").config();

const databaseConfig = {
  client: "pg",
  connection: {
    host: process.env.DATABASE_HOST || "localhost",
    port: Number(process.env.DATABASE_PORT) || 5432,
    database: process.env.DATABASE_NAME || "szakdolgozat",
    user: process.env.DATABASE_USER || "postgres",
    password: process.env.DATABASE_PASSWORD || "password",
  },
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
