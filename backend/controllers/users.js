const knex = require("../db");
const crypto = require("crypto");

const hashPassword = (password, salt) => {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
};

const getAllUsers = async () => {
  try {
    return await knex("users").select("*");
  } catch (error) {
    throw error;
  }
};

const getUserById = async (user_id) => {
  try {
    return await knex("users").where({ user_id }).first();
  } catch (error) {
    throw error;
  }
};

const addUser = async (user) => {
  const { username, email, password } = user;
  const hashedPassword = hashPassword(password, username);

  let trx;
  try {
    trx = await knex.transaction();

    const [user_id] = await trx("users")
      .insert({
        username,
        email,
        password: hashedPassword,
      })
      .returning("user_id");

    await trx("user_role").insert({
      user_id,
      role_id: 2, // default role: "user"
    });

    await trx.commit();
    return { user_id };
  } catch (error) {
    if (trx) await trx.rollback();
    throw error;
  }
};

const updateUserById = async (user_id, updates) => {
  try {
    return await knex("users").where({ user_id }).update(updates);
  } catch (error) {
    throw error;
  }
};

const deleteUserByUsername = async (username) => {
  let trx;
  try {
    trx = await knex.transaction();

    const user = await trx("users").where({ username }).first();
    if (!user) throw new Error("User not found");

    await trx("user_role").where({ user_id: user.user_id }).del();
    await trx("users").where({ username }).del();

    await trx.commit();
  } catch (error) {
    if (trx) await trx.rollback();
    throw error;
  }
};

const loginUser = async (identifier, password) => {
  try {
    // determine if identifier is an email
    const isEmail = identifier.includes("@");
    const user = await knex("users")
      .where(isEmail ? { email: identifier } : { username: identifier })
      .first();

    if (!user) return null;

    const hashedPassword = hashPassword(password, user.username);
    if (hashedPassword !== user.password) return null;

    return user;
  } catch (error) {
    throw error;
  }
};

const checkAuth = async (user_id) => {
  try {
    return await knex("users")
      .select(
        "users.username",
        "users.email",
        "users.profile_picture",
        knex.raw("json_agg(roles.role_name) AS roles")
      )
      .leftJoin("user_role", "users.user_id", "user_role.user_id")
      .leftJoin("roles", "user_role.role_id", "roles.role_id")
      .where("users.user_id", user_id)
      .groupBy("users.user_id");
  } catch (error) {
    throw error;
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  addUser,
  updateUserById,
  deleteUserByUsername,
  loginUser,
  checkAuth,
};
