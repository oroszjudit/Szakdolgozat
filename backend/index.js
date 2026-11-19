// start the CATSLOCK backend
require("dotenv").config();

const Fastify = require("fastify");
const knex = require("./db");
const { HttpError } = require("./lib/errors");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";

function buildServer() {
  const fastify = Fastify({
    logger: { level: process.env.NODE_ENV === "production" ? "info" : "debug" },
    trustProxy: true, // read the real request.ip behind a reverse proxy
  });

  // allow cross-origin requests only when the frontend is not served through the Vite proxy
  // (cookies across origins need credentials and an exact origin)
  if (process.env.FRONTEND_URL) {
    fastify.register(require("@fastify/cors"), {
      origin: process.env.FRONTEND_URL.split(",").map((s) => s.trim()),
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    });
  }

  fastify.register(require("./plugins/auth"));

  // describe the API for Swagger: every route's schema becomes part of an OpenAPI document,
  // readable at /api/docs (try the endpoints there; sign in first through POST /api/auth/login)
  fastify.register(require("@fastify/swagger"), {
    openapi: {
      info: { title: "CATSLOCK API", description: "Backend of the CATSLOCK study app", version: "2.0.0" },
      tags: [
        { name: "auth", description: "Sign up, sign in, sign out" },
        { name: "me", description: "The signed-in user's own data" },
        { name: "sessions", description: "Study sessions" },
        { name: "admin", description: "Admin panel (needs the admin role)" },
      ],
      components: { securitySchemes: { cookieAuth: { type: "apiKey", in: "cookie", name: "catslock_token" } } },
    },
  });
  fastify.register(require("@fastify/swagger-ui"), { routePrefix: "/api/docs" });

  // put every endpoint under /api
  fastify.register(
    async (api) => {
      api.get("/health", { schema: { tags: ["auth"], description: "Is the server and the database up?" } }, async () => {
        await knex.raw("SELECT 1");
        return { ok: true };
      });
      api.register(require("./routes/auth"));
      api.register(require("./routes/me"));
      api.register(require("./routes/sessions"));
      api.register(require("./routes/admin"));
    },
    { prefix: "/api" }
  );

  // send every error in the same format: { code, message }
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply.code(error.statusCode).send({ code: error.code, message: error.message });
    }
    if (error.validation) {
      return reply.code(400).send({ code: "validation", message: error.message });
    }
    if (error.code === "23505") {
      // turn a PostgreSQL unique violation into 409 (e.g. two sign-ups with the same email at once)
      return reply.code(409).send({ code: "conflict", message: "Already exists" });
    }
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ code: error.code || "bad_request", message: error.message });
    }
    request.log.error(error);
    return reply.code(500).send({ code: "server_error", message: "Something went wrong on the server" });
  });

  fastify.setNotFoundHandler((request, reply) => {
    reply.code(404).send({ code: "not_found", message: `No route: ${request.method} ${request.url}` });
  });

  return fastify;
}

async function start() {
  const fastify = buildServer();

  // close the server and the database connections cleanly on Ctrl+C
  const shutdown = async (signal) => {
    fastify.log.info(`${signal} received, shutting down`);
    await fastify.close();
    await knex.destroy();
    process.exit(0);
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  try {
    await fastify.listen({ port: PORT, host: HOST });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// start only when run directly (node index.js), not when imported by a test
if (require.main === module) start();

module.exports = { buildServer };
