const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "User Data Manager API",
      version: "1.0.0",
      description: "API documentation for the User Data Manager project",
    },
    servers: [
      {
        url: "http://localhost:4000",
        description: "Local server",
      },
    ],
  },
  apis: ["./src/routes/*.js"], // Keep this to generate from JSDoc in routes
};

module.exports = swaggerJsdoc(options);
