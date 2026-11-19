// give the cat a fur colour (a reward of the cat-care achievements, see lib/catalog.js);
// a separate migration, so the existing data stays (the name sorts after create-tables.js)

exports.up = async function (knex) {
  await knex.schema.alterTable("cat", (table) => {
    table.string("fur", 20).notNullable().defaultTo("black");
  });
};

exports.down = async function (knex) {
  await knex.schema.alterTable("cat", (table) => {
    table.dropColumn("fur");
  });
};
