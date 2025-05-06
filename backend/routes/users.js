const {
  getAllUsers,
  getUserById,
  addUser,
  updateUserById,
  deleteUserByUsername,
  loginUser,
  checkAuth,
} = require("../controllers/users");

const Item = {
  type: "object",
  properties: {
    user_id: { type: "integer" },
    email: { type: "string" },
    username: { type: "string" },
    password: { type: "string" },
    created_at: { type: "string" },
  },
};

function UserRoutes(fastify, options, done) {
  const getItemsOpts = {
    schema: {
      description: "Get all users",
      response: {
        200: {
          type: "array",
          items: Item,
        },
      },
    },
    handler: getAllUsers,
    onRequest: [fastify.authenticate],
  };

  const getItemOpts = {
    schema: {
      description: "Get user by id",
      response: {
        200: Item,
      },
    },
    handler: async (request, reply) => {
      const { user_id } = request.params;
      const user = await getUserById(user_id);
      reply.send(user);
    },
    onRequest: [fastify.authenticate],
  };

  const postItemOpts = {
    schema: {
      description: "Add a new user",
      body: {
        type: "object",
        required: ["email", "username", "password"],
        properties: {
          email: { type: "string" },
          username: { type: "string" },
          password: { type: "string" },
        },
      },
      response: {
        201: {
          type: "object",
          properties: {
            user_id: { type: "integer" },
          },
        },
        409: {
          type: "object",
          properties: {
            message: { type: "string" },
          },
        },
      },
    },
    handler: async (request, reply) => {
      try {
        const user = await addUser(request.body);
        reply.code(201).send(user);
      } catch (err) {
        reply.code(409).send({ message: err.message });
      }
    },
  };

  const deleteByUsernameOpts = {
    schema: {
      description: "Delete user by username",
      response: {
        200: {
          type: "object",
          properties: {
            message: { type: "string" },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const { username } = request.params;
      try {
        await deleteUserByUsername(username);
        reply.send({ message: "User deleted" });
      } catch (err) {
        reply.code(404).send({ message: err.message });
      }
    },
    onRequest: [fastify.authenticate],
  };

  const updateItemOpts = {
    schema: {
      description: "Update user by id",
      response: {
        200: {
          type: "object",
          properties: {
            message: { type: "string" },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const { user_id } = request.params;
      await updateUserById(user_id, request.body);
      reply.send({ message: "User updated" });
    },
    onRequest: [fastify.authenticate],
  };

  const loginOpts = {
    schema: {
      description: "Login user",
      body: {
        type: "object",
        required: ["identifier", "password"],
        properties: {
          identifier: { type: "string" }, // username or email
          password: { type: "string" },
        },
      },
      response: {
        200: {
          type: "object",
          properties: {
            message: { type: "string" },
            user: Item,
          },
        },
        401: {
          type: "object",
          properties: {
            message: { type: "string" },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const { identifier, password } = request.body;
      const user = await loginUser(identifier, password);
      if (!user) {
        return reply.code(401).send({ message: "Invalid credentials" });
      }
      reply.send({ message: "Login successful", user });
    },
  };

  const checkAuthOpts = {
    onRequest: [fastify.authenticate],
    handler: async (request, reply) => {
      const user_id = request.user.user_id;
      const result = await checkAuth(user_id);
      reply.send(result[0]);
    },
  };

  // Route-k
  fastify.get("/user", getItemsOpts);
  fastify.get("/user/:user_id", getItemOpts);
  fastify.post("/user", postItemOpts);
  fastify.delete("/user/username/:username", deleteByUsernameOpts);
  fastify.put("/user/:user_id", updateItemOpts);
  fastify.post("/user/login", loginOpts);
  fastify.get("/checkAuth", checkAuthOpts);

  done();
}

module.exports = UserRoutes;
