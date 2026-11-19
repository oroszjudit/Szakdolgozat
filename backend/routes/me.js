// endpoints for the signed-in user's own data; all of them need a valid session
const me = require("../controllers/me");
const { stringArray } = require("../lib/schemas");
const { SUBJECT_MAX_LENGTH } = require("../lib/catalog");

async function meRoutes(fastify) {
  fastify.addHook("onRequest", fastify.authenticate);

  fastify.get("/me/state", {
    schema: { tags: ["me"], security: [{ cookieAuth: [] }], description: "Everything the app needs after sign-in" },
    handler: async (request) => me.getState(request.currentUser.user_id),
  });

  fastify.patch("/me/profile", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Change name and major",
      body: {
        type: "object",
        additionalProperties: false,
        properties: { name: { type: "string", maxLength: 40 }, major: { type: "string", maxLength: 60 } },
      },
    },
    handler: async (request) => ({ user: await me.updateProfile(request.currentUser.user_id, request.body) }),
  });

  fastify.patch("/me/settings", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Change any of the settings; only the fields sent are changed",
      body: {
        type: "object",
        additionalProperties: false,
        properties: {
          rhythm: { type: "string" },
          prefs: stringArray(4, 20),
          preferences: { type: "object", additionalProperties: { type: "boolean" } },
          themeId: { type: "string", maxLength: 30 },
          equipped: { type: "object" },
          timezone: { type: "string", maxLength: 64 },
          onboarded: { type: "boolean" },
        },
      },
    },
    handler: async (request) => ({ settings: await me.updateSettings(request.currentUser.user_id, request.body) }),
  });

  fastify.put("/me/subjects", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Replace the subject list (in order)",
      body: {
        type: "object",
        required: ["subjects"],
        additionalProperties: false,
        properties: { subjects: stringArray(30, SUBJECT_MAX_LENGTH) },
      },
    },
    handler: async (request) => ({ subjects: await me.setSubjects(request.currentUser.user_id, request.body.subjects) }),
  });

  fastify.put("/me/custom-timer", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Save the custom timer (minutes)",
      body: {
        type: "object",
        required: ["focus", "break"],
        additionalProperties: false,
        properties: { focus: { type: "integer" }, break: { type: "integer" } },
      },
    },
    handler: async (request) => ({ customTimer: await me.setCustomTimer(request.currentUser.user_id, request.body) }),
  });

  fastify.delete("/me/custom-timer", {
    schema: { tags: ["me"], security: [{ cookieAuth: [] }], description: "Remove the custom timer" },
    handler: async (request) => {
      await me.deleteCustomTimer(request.currentUser.user_id);
      return { customTimer: null };
    },
  });

  fastify.patch("/me/cat", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Rename the cat and/or change its fur colour (an unlocked one)",
      body: {
        type: "object",
        additionalProperties: false,
        properties: { name: { type: "string", maxLength: 20 }, fur: { type: "string", maxLength: 20 } },
      },
    },
    handler: async (request) => me.updateCat(request.currentUser.user_id, request.body),
  });

  fastify.put("/me/password", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Change the password (needs the current one)",
      body: {
        type: "object",
        required: ["currentPassword", "newPassword"],
        additionalProperties: false,
        properties: { currentPassword: { type: "string", maxLength: 128 }, newPassword: { type: "string", maxLength: 128 } },
      },
    },
    handler: async (request) => {
      await me.changePassword(request.currentUser.user_id, request.body);
      return { ok: true };
    },
  });

  fastify.delete("/me", {
    schema: {
      tags: ["me"],
      security: [{ cookieAuth: [] }],
      description: "Delete the own account and all of its data (needs the password)",
      body: {
        type: "object",
        required: ["password"],
        additionalProperties: false,
        properties: { password: { type: "string", maxLength: 128 } },
      },
    },
    handler: async (request, reply) => {
      await me.deleteOwnAccount(request.currentUser.user_id, request.body);
      reply.clearAuthCookie();
      return { ok: true };
    },
  });

  fastify.post("/me/cat/feed", {
    schema: { tags: ["me"], security: [{ cookieAuth: [] }], description: "Give the cat one fish from the pantry" },
    handler: async (request) => me.feedCat(request.currentUser.user_id),
  });
}

module.exports = meRoutes;