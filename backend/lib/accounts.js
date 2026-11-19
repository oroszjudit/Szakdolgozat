// create and protect accounts; used by sign-up, the seed and the admin panel
const { hashPassword } = require("./password");
const { conflict } = require("./errors");
const { DEFAULT_SUBJECTS, DEFAULT_CAT_NAME, DEFAULT_PREFERENCES, DEFAULT_THEME_ID } = require("./catalog");
const { safeTz } = require("./time");

// create an account with everything that belongs to it: settings, the cat,
// the default subjects and the treat balance; return the new user_id
// (runs inside a transaction, so either all of it is saved or none of it)
async function createAccount(trx, { name, email, password, major = "", timezone }, roleName = "user") {
  const role = await trx("role").where({ role_name: roleName }).first();
  if (!role) throw new Error(`Role "${roleName}" does not exist. Run: npm run seed`);

  const cleanEmail = email.toLowerCase();
  const [{ user_id }] = await trx("users")
    .insert({
      username: name,
      email: cleanEmail,
      password: await hashPassword(password),
      major,
      role_id: role.role_id,
    })
    .returning("user_id");

  await trx("user_settings").insert({
    user_id,
    preferences: JSON.stringify(DEFAULT_PREFERENCES),
    theme_id: DEFAULT_THEME_ID,
    timezone: safeTz(timezone),
  });
  await trx("cat").insert({ user_id, name: DEFAULT_CAT_NAME });
  await trx("subjects").insert(DEFAULT_SUBJECTS.map((subject_name, position) => ({ user_id, subject_name, position })));
  await trx("rewards").insert({ user_id, reward_type: "treat", quantity: 0 });
  await trx("user_log").insert({ user_id, username: name, name, email: cleanEmail, operation: "register", created_by: user_id });

  return user_id;
}

// make sure at least one active admin remains besides `exceptUserId`
// (called before an admin is demoted, suspended or deleted)
async function ensureAnotherAdmin(trx, exceptUserId) {
  const [{ count }] = await trx("users")
    .join("role", "users.role_id", "role.role_id")
    .where({ "role.role_name": "admin", "users.status": "active" })
    .whereNot("users.user_id", exceptUserId)
    .count({ count: "*" });
  if (Number(count) === 0) throw conflict("last_admin", "At least one active admin must remain");
}

module.exports = { createAccount, ensureAnotherAdmin };
