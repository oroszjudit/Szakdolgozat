require("dotenv").config();

const databaseConfig = {
  client: "postgresql",
  connection: {
    host: process.env.DATABASE_HOST || "localhost",
    port: process.env.DATABASE_PORT || 5432,
    database: process.env.DATABASE_NAME || "idopontfoglalo",
    user: process.env.DATABASE_USER || "postgres",
    password: process.env.DATABASE_PASSWORD || "password",
  },
  pool: {
    min: 2,
    max: 10,
  },
  migrations: {
    directory: "./dbmigrations", // <-- ezt keresi majd
    tableName: "knex_migrations",
  },
};

module.exports = {
  development: databaseConfig,
  staging: databaseConfig,
  production: databaseConfig,
};
