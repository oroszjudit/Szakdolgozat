/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  await knex.schema.createTable("users", (table) => {
    table.increments("user_id").primary();
    table.string("username", 60).notNullable();
    table.string("email", 100).notNullable();
    table.string("password", 100).notNullable();
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("subjects", (table) => {
    table.increments("subject_id").primary();
    table.string("subject_name", 60).notNullable();
  });

  await knex.schema.createTable("custom_timers", (table) => {
    table.increments("timer_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("name", 50);
    table.integer("study_time").notNullable();
    table.integer("break_time").notNullable();
    table.integer("long_break_time");
    table.integer("cycles").defaultTo(1);
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("study_sessions", (table) => {
    table.increments("session_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table
      .integer("subject_id")
      .unsigned()
      .references("subject_id")
      .inTable("subjects")
      .onDelete("CASCADE");
    table
      .integer("timer_id")
      .unsigned()
      .references("timer_id")
      .inTable("custom_timers")
      .onDelete("SET NULL");
    table.integer("study_time");
    table.integer("break_time");
    table
      .timestamp("completed_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("rewards", (table) => {
    table.increments("reward_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("reward_type", 50).defaultTo("ticket");
    table.integer("quantity").defaultTo(0);
    table
      .timestamp("unlocked_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("achievements", (table) => {
    table.increments("achievement_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table
      .timestamp("unlocked_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("login_logs", (table) => {
    table.increments("log_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table
      .timestamp("login_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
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
    table.string("event_type", 50);
    table
      .timestamp("timestamp", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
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
    table.string("reward_type", 50).defaultTo("ticket");
    table.integer("quantity").defaultTo(0);
    table
      .timestamp("unlocked_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("achievement_logs", (table) => {
    table.increments("log_id").primary();
    table
      .integer("achievement_id")
      .unsigned()
      .references("achievement_id")
      .inTable("achievements")
      .onDelete("CASCADE");
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table
      .timestamp("unlocked_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("cat", (table) => {
    table.increments("cat_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .unique()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE");
    table.string("name", 50).notNullable().defaultTo("Mochi");
    table.integer("hunger").defaultTo(100);
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  // AUTH

  await knex.schema.createTable("role", (table) => {
    table.increments("role_id").primary();
    table.string("role_name");
    table.string("role_desc");
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("permission", (table) => {
    table.increments("permission_id").primary();
    table.string("permission_name");
    table.string("permission_desc");
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("role_permission", (table) => {
    table.increments("role_permission_id").primary();
    table
      .integer("role_id")
      .unsigned()
      .references("role_id")
      .inTable("role")
      .onDelete("CASCADE")
      .onUpdate("CASCADE");
    table
      .integer("permission_id")
      .unsigned()
      .references("permission_id")
      .inTable("permission")
      .onDelete("CASCADE")
      .onUpdate("CASCADE");
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("user_log", (table) => {
    table.increments("user_log_id").primary();
    table
      .integer("user_id")
      .unsigned()
      .references("user_id")
      .inTable("users")
      .onDelete("CASCADE")
      .onUpdate("CASCADE");
    table.string("username");
    table.string("name");
    table.string("password");
    table.string("email");
    table.string("operation");
    table.integer("created_by");
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  await knex.schema
    .dropTableIfExists("user_log")
    .dropTableIfExists("role_permission")
    .dropTableIfExists("permission")
    .dropTableIfExists("role")
    .dropTableIfExists("cat")
    .dropTableIfExists("achievement_logs")
    .dropTableIfExists("reward_logs")
    .dropTableIfExists("study_logs")
    .dropTableIfExists("login_logs")
    .dropTableIfExists("achievements")
    .dropTableIfExists("rewards")
    .dropTableIfExists("study_sessions")
    .dropTableIfExists("custom_timers")
    .dropTableIfExists("subjects")
    .dropTableIfExists("users");
};
