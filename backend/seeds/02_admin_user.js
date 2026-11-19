// create the first admin account from ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD in .env;
// skip it if that email already exists (so running the seed again is safe)
require("dotenv").config();
const { createAccount } = require("../lib/accounts");

exports.seed = async function (knex) {
  const name = process.env.ADMIN_NAME || "Admin";
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || !password) {
    console.log("Admin seed skipped: set ADMIN_EMAIL and ADMIN_PASSWORD in .env");
    return;
  }

  const existing = await knex("users").where({ email }).first();
  if (existing) {
    console.log(`Admin seed skipped: ${email} already exists`);
    return;
  }

  await knex.transaction((trx) => createAccount(trx, { name, email, password }, "admin"));
  console.log(`Admin account created: ${email}`);
};
