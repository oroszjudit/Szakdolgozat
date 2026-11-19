// create one shared knex instance for the whole app
const config = require("./knexfile");

const env = process.env.NODE_ENV || "development";

module.exports = require("knex")(config[env] || config.development);
