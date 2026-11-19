// create the CATSLOCK database schema
//
// reworked from the first version: every original table is kept, with the
// changes the frontend needs:
//  - role / permission / role_permission: users.role_id points at a role,
//    permissions are checked on every admin endpoint
//  - users: email is unique, password is a salted scrypt hash, plus major,
//    status (active / suspended) and last_active_at
//  - user_settings (new): rhythm, onboarding answers, toggles, theme,
//    equipped items, time zone
//  - subjects: belong to one user (they were global before)
//  - study_sessions: keep the subject's name too, so a session survives the
//    subject being removed; soft delete (deleted_at) makes "Undo" possible
//  - achievements: store WHICH achievement was unlocked (achievement_key)
//  - cat_feeds (new): one row per fish given to the cat; fullness is computed
//    from these, never stored
//  - logs: login_logs, study_logs, reward_logs, achievement_logs and
//    user_log (account changes + admin audit log)
//
// durations: study_sessions.study_time is in SECONDS, every *_time column in
// custom_timers is in MINUTES (same units as the frontend)
exports.up = async function (knex) {
  // ---------- AUTH: roles and permissions ----------

  await knex.schema.createTable("role", (table) => {
    table.increments("role_id").primary();
    table.string("role_name", 30).notNullable().unique();
    table.string("role_desc", 255);
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("permission", (table) => {
    table.increments("permission_id").primary();
    table.string("permission_name", 60).notNullable().unique();
    table.string("permission_desc", 255);
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("role_permission", (table) => {
    table.increments("role_permission_id").primary();
    table
      .integer("role_id")
      .unsigned()
      .notNullable()
      .references("role_id")
      .inTable("role")
      .onDelete("CASCADE")
      .onUpdate("CASCADE");
    table
      .integer("permission_id")
      .unsigned()
      .notNullable()
      .references("permission_id")
      .inTable("permission")
      .onDelete("CASCADE")
      .onUpdate("CASCADE");
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(["role_id", "permission_id"]);
  });

  // ---------- Users ----------

  await knex.schema.createTable("users", (table) => {
    table.increments("user_id").primary();
    table.string("username", 60).notNullable(); // display name ("Name or nickname")
    table.string("email", 254).notNullable().unique(); // always stored in lower case
    table.string("password", 255).notNullable(); // "scrypt$salt$hash", never the plain password
    table.string("major", 60).notNullable().defaultTo("");
    table
      .integer("role_id")
      .unsigned()
      .notNullable()
      .references("role_id")
      .inTable("role")
      .onUpdate("CASCADE"); // no cascade delete: a role in use cannot be removed
    table.string("status", 20).notNullable().defaultTo("active"); // active | suspended
    table.timestamp("last_active_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
  await knex.raw(`ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'suspended'))`);

  await knex.schema.createTable("user_settings", (table) => {
    table
      .integer("user_id")
      .unsigned()
      .primary()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("rhythm", 20).notNullable().defaultTo("classic"); // classic | focused | deep | flow | custom
    table.jsonb("study_prefs").notNullable().defaultTo("[]"); // onboarding answers: ["deep", "night", ...]
    table.jsonb("preferences").notNullable().defaultTo("{}"); // switches: { late, long, quiet, chime, notify }
    table.string("theme_id", 30).notNullable().defaultTo("neon");
    table.jsonb("equipped").notNullable().defaultTo("{}"); // { neck: { id: "bow", color: "rose" } }
    table.string("timezone", 64).notNullable().defaultTo("Europe/Budapest");
    table.boolean("onboarded").notNullable().defaultTo(false);
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  // ---------- Study ----------

  await knex.schema.createTable("subjects", (table) => {
    table.increments("subject_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("subject_name", 60).notNullable();
    table.integer("position").notNullable().defaultTo(0); // order on the Study page
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(["user_id", "subject_name"]);
  });

  await knex.schema.createTable("custom_timers", (table) => {
    table.increments("timer_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .unique() // the frontend has one custom timer per user
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("name", 50).notNullable().defaultTo("Custom");
    table.integer("study_time").notNullable(); // minutes (5-180)
    table.integer("break_time").notNullable(); // minutes (1-60)
    table.integer("long_break_time"); // minutes, optional
    table.integer("cycles").notNullable().defaultTo(1);
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("study_sessions", (table) => {
    table.increments("session_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table
      .integer("subject_id")
      .unsigned()
      .references("subject_id")
      .inTable("subjects")
      .onDelete("SET NULL"); // removing a subject keeps its sessions
    table.string("subject_name", 60).notNullable(); // the name at the time of the session
    table
      .integer("timer_id")
      .unsigned()
      .references("timer_id")
      .inTable("custom_timers")
      .onDelete("SET NULL");
    table.string("mode", 30).notNullable().defaultTo("Pomodoro"); // English mode name, the frontend translates it
    table.integer("study_time").notNullable(); // SECONDS of focus
    table.integer("break_time"); // minutes of the break that followed
    table.timestamp("completed_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp("deleted_at", { useTz: true }); // soft delete (Undo)
    table.index(["user_id", "completed_at"]);
  });

  // ---------- Companion and rewards ----------

  await knex.schema.createTable("cat", (table) => {
    table.increments("cat_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .unique()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("name", 50).notNullable().defaultTo("Kuglóf");
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("cat_feeds", (table) => {
    table.increments("feed_id").primary();
    table
      .integer("cat_id")
      .unsigned()
      .notNullable()
      .references("cat_id")
      .inTable("cat")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.timestamp("fed_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.index(["user_id", "fed_at"]);
  });

  // keep one balance row per user and reward type ("treat" = fish earned by focus time)
  await knex.schema.createTable("rewards", (table) => {
    table.increments("reward_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("reward_type", 50).notNullable().defaultTo("treat");
    table.integer("quantity").notNullable().defaultTo(0);
    table.timestamp("unlocked_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(["user_id", "reward_type"]);
  });

  await knex.schema.createTable("achievements", (table) => {
    table.increments("achievement_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .notNullable()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("achievement_key", 50).notNullable(); // e.g. "first-bond"
    table.timestamp("unlocked_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(["user_id", "achievement_key"]);
  });

  // ---------- Logs ----------

  await knex.schema.createTable("login_logs", (table) => {
    table.increments("log_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.boolean("success").notNullable().defaultTo(true);
    table.string("ip", 64);
    table.string("user_agent", 255);
    table.timestamp("login_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("study_logs", (table) => {
    table.increments("log_id").primary();
    table
      .integer("session_id")
      .unsigned()
      .references("session_id")
      .inTable("study_sessions")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("event_type", 50).notNullable(); // created | updated | deleted | restored
    table.jsonb("details"); // what changed
    table.timestamp("timestamp", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("reward_logs", (table) => {
    table.increments("log_id").primary();
    table
      .integer("reward_id")
      .unsigned()
      .references("reward_id")
      .inTable("rewards")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("reward_type", 50).notNullable().defaultTo("treat");
    table.integer("quantity").notNullable().defaultTo(0); // change: +1, -1 ...
    table.timestamp("unlocked_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("achievement_logs", (table) => {
    table.increments("log_id").primary();
    table
      .integer("achievement_id")
      .unsigned()
      .references("achievement_id")
      .inTable("achievements")
      .onDelete("SET NULL"); // the log stays after a revoke
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("achievement_key", 50).notNullable();
    table.string("event_type", 20).notNullable().defaultTo("unlocked"); // unlocked | revoked
    table.timestamp("unlocked_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  // log account changes and admin actions; SET NULL keeps the entries
  // (with the name and email snapshot) after an account is deleted
  await knex.schema.createTable("user_log", (table) => {
    table.increments("user_log_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("SET NULL")
      .onUpdate("CASCADE");
    table.string("username"); // snapshot of the target account
    table.string("name"); // name of whoever did it (the admin, or the user themselves)
    table.string("password"); // always NULL: passwords and hashes are never logged
    table.string("email");
    table.string("operation", 30).notNullable(); // register | profile | password | delete_self | role | suspend | reactivate | delete
    table.string("value", 60); // e.g. the new role
    table
      .integer("created_by")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("SET NULL");
    table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};

// drop every table, in reverse order (children before parents)
exports.down = async function (knex) {
  await knex.schema
    .dropTableIfExists("user_log")
    .dropTableIfExists("achievement_logs")
    .dropTableIfExists("reward_logs")
    .dropTableIfExists("study_logs")
    .dropTableIfExists("login_logs")
    .dropTableIfExists("achievements")
    .dropTableIfExists("rewards")
    .dropTableIfExists("cat_feeds")
    .dropTableIfExists("cat")
    .dropTableIfExists("study_sessions")
    .dropTableIfExists("custom_timers")
    .dropTableIfExists("subjects")
    .dropTableIfExists("user_settings")
    .dropTableIfExists("users")
    .dropTableIfExists("role_permission")
    .dropTableIfExists("permission")
    .dropTableIfExists("role");
};