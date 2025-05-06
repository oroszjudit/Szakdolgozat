// index.js

const Fastify = require("fastify");
require("dotenv").config();
const { knex } = require("./db");
const userRoutes = require("./routes/users");

const fastify = Fastify({ logger: true });

// --- JWT plugin setup ---
fastify.register(require("@fastify/jwt"), {
  secret: process.env.JWT_SECRET || "secretKeyForSzakdolgozat213edaefw",
});

fastify.decorate("authenticate", async function (request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.code(401).send({ message: "Unauthorized" });
  }
});
// --- /JWT plugin setup ---

// --- Register routes ---
fastify.register(userRoutes);

// --- Példa endpoint: összes user lekérdezése ---
fastify.get("/api/users", async (request, reply) => {
  try {
    const users = await knex("users").select("*");
    return users;
  } catch (err) {
    console.error(err);
    reply.code(500).send({ error: "Database error" });
  }
});

// --- Start szerver ---
const start = async () => {
  try {
    await fastify.listen({ port: 3000, host: "0.0.0.0" });
    console.log("Server is running at http://localhost:3000");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
