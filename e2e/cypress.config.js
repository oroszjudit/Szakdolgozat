const { defineConfig } = require('cypress');

// run against the dev frontend; /api is proxied by vite to the dev:test backend
module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    viewportWidth: 1440,
    viewportHeight: 900,
    defaultCommandTimeout: 8000,
    video: false,
  },
  env: {
    apiUrl: 'http://localhost:5173/api',
  },
});
