// endpoints for the signed-in user's study sessions
const sessions = require("../controllers/sessions");
const { idParams } = require("../lib/schemas");
const { SUBJECT_MAX_LENGTH } = require("../lib/catalog");

async function sessionRoutes(fastify) {
  fastify.addHook("onRequest", fastify.authenticate);

  fastify.post("/sessions", {
    schema: {
      tags: ["sessions"],
      security: [{ cookieAuth: [] }],
      description: "Save a finished session",
      body: {
        type: "object",
        required: ["subject", "seconds", "mode"],
        additionalProperties: false,
        properties: {
          subject: { type: "string", maxLength: SUBJECT_MAX_LENGTH },
          seconds: { type: "integer" },
          mode: { type: "string", maxLength: 30 },
          breakMinutes: { type: "integer" },
        },
      },
    },
    handler: async (request, reply) => {
      reply.code(201);
      return sessions.createSession(request.currentUser.user_id, request.body);
    },
  });

  fastify.patch("/sessions/:id", {
    schema: {
      tags: ["sessions"],
      security: [{ cookieAuth: [] }],
      description: "Fix a session's subject or length",
      params: idParams,
      body: {
        type: "object",
        additionalProperties: false,
        properties: { subject: { type: "string", maxLength: SUBJECT_MAX_LENGTH }, seconds: { type: "integer" } },
      },
    },
    handler: async (request) => sessions.updateSession(request.currentUser.user_id, request.params.id, request.body),
  });

  fastify.delete("/sessions/:id", {
    schema: { tags: ["sessions"], security: [{ cookieAuth: [] }], description: "Delete a session (can be undone)", params: idParams },
    handler: async (request) => sessions.deleteSession(request.currentUser.user_id, request.params.id),
  });

  fastify.post("/sessions/:id/restore", {
    schema: { tags: ["sessions"], security: [{ cookieAuth: [] }], description: "Undo a delete", params: idParams },
    handler: async (request) => sessions.restoreSession(request.currentUser.user_id, request.params.id),
  });
}

module.exports = sessionRoutes;
