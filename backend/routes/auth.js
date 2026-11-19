// sign-up, sign-in and sign-out endpoints
const { register, login, currentUser } = require("../controllers/auth");

// describe the user in the responses (Fastify also drops any field not listed here)
const UserSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    name: { type: "string" },
    email: { type: "string" },
    major: { type: "string" },
    role: { type: "string" },
  },
};

const UserResponse = { type: "object", properties: { user: UserSchema } };

async function authRoutes(fastify) {
  fastify.post("/auth/register", {
    schema: {
      tags: ["auth"],
      description: "Create an account and sign in",
      body: {
        type: "object",
        required: ["name", "email", "password"],
        additionalProperties: false,
        properties: {
          name: { type: "string", maxLength: 40 },
          email: { type: "string", maxLength: 254 },
          password: { type: "string", maxLength: 128 },
          major: { type: "string", maxLength: 60 },
          timezone: { type: "string", maxLength: 64 },
        },
      },
      response: { 201: UserResponse },
    },
    handler: async (request, reply) => {
      const user = await register(request.body);
      await reply.setAuthCookie(user.id, true); // keep a new user signed in
      reply.code(201);
      return { user };
    },
  });

  fastify.post("/auth/login", {
    schema: {
      tags: ["auth"],
      description: "Sign in with email and password",
      body: {
        type: "object",
        required: ["email", "password"],
        additionalProperties: false,
        properties: {
          email: { type: "string", maxLength: 254 },
          password: { type: "string", maxLength: 128 },
          remember: { type: "boolean" },
        },
      },
      response: { 200: UserResponse },
    },
    handler: async (request, reply) => {
      const user = await login(request.body, { ip: request.ip, userAgent: request.headers["user-agent"] });
      await reply.setAuthCookie(user.id, !!request.body.remember);
      return { user };
    },
  });

  fastify.post("/auth/logout", {
    schema: { tags: ["auth"], description: "Sign out (clears the cookie)" },
    handler: async (request, reply) => {
      reply.clearAuthCookie();
      return { ok: true };
    },
  });

  fastify.get("/auth/me", {
    schema: { tags: ["auth"], security: [{ cookieAuth: [] }], description: "The signed-in user (401 if nobody is signed in)", response: { 200: UserResponse } },
    onRequest: [fastify.authenticate],
    handler: async (request) => ({ user: await currentUser(request.currentUser.user_id) }),
  });
}

module.exports = authRoutes;
