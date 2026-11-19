// admin endpoints; hiding the admin page in the UI is only convenience,
// the real check is here: signed in + the role has the permission
const admin = require("../controllers/admin");
const { idParams } = require("../lib/schemas");

async function adminRoutes(fastify) {
  fastify.addHook("onRequest", fastify.authenticate);
  const can = (permission) => [fastify.requirePermission(permission)];

  fastify.get("/admin/users", {
    schema: { tags: ["admin"], security: [{ cookieAuth: [] }], description: "All users with their totals" },
    preHandler: can("admin.users.read"),
    handler: async () => admin.listUsers(),
  });

  fastify.get("/admin/stats", {
    schema: { tags: ["admin"], security: [{ cookieAuth: [] }], description: "Aggregated system numbers" },
    preHandler: can("admin.stats.read"),
    handler: async (request) => admin.systemStats(request.currentUser.user_id),
  });

  fastify.get("/admin/audit", {
    schema: { tags: ["admin"], security: [{ cookieAuth: [] }], description: "The admin action log, newest first" },
    preHandler: can("admin.audit.read"),
    handler: async () => admin.auditLog(),
  });

  fastify.patch("/admin/users/:id/role", {
    schema: {
      tags: ["admin"],
      security: [{ cookieAuth: [] }],
      description: "Make a user an admin or a regular user",
      params: idParams,
      body: { type: "object", required: ["role"], additionalProperties: false, properties: { role: { type: "string", enum: ["user", "admin"] } } },
    },
    preHandler: can("admin.users.manage"),
    handler: async (request) => admin.setRole(request.currentUser, request.params.id, request.body.role),
  });

  fastify.patch("/admin/users/:id/status", {
    schema: {
      tags: ["admin"],
      security: [{ cookieAuth: [] }],
      description: "Suspend or reactivate a user",
      params: idParams,
      body: { type: "object", required: ["status"], additionalProperties: false, properties: { status: { type: "string", enum: ["active", "suspended"] } } },
    },
    preHandler: can("admin.users.manage"),
    handler: async (request) => admin.setStatus(request.currentUser, request.params.id, request.body.status),
  });

  fastify.delete("/admin/users/:id", {
    schema: { tags: ["admin"], security: [{ cookieAuth: [] }], description: "Delete a user and all of their data", params: idParams },
    preHandler: can("admin.users.manage"),
    handler: async (request) => admin.deleteUser(request.currentUser, request.params.id),
  });
}

module.exports = adminRoutes;
