## How to run

You need the backend and the frontend running first.

1. In the backend folder: `npm run dev:test`
   (this resets the test database and starts the server)
2. In the frontend folder: `npm run dev`
3. In this folder:
   - `npm install` (first time only!)
   - `npm run cy:open` to run the tests in the Cypress window
   - `npm run cy:run` to run them in the terminal

## Structure

- `cypress/e2e/` – the tests
- `cypress/pages/` – page objects (one file per page)
- `cypress/support/` – shared commands, like logging in
- `cypress/fixtures/` – test data