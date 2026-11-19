// share the request schemas that several route files use

// validate an ":id" in the URL (a positive whole number)
const idParams = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "integer", minimum: 1 } },
};

// describe a list of short strings
const stringArray = (maxItems, maxLength) => ({ type: "array", maxItems, items: { type: "string", maxLength } });

module.exports = { idParams, stringArray };
