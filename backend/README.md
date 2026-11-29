# Szakdolgozat - Backend

## Before running
 - Download the latest version of PostgreSQL (https://www.postgresql.org/download/)
 - Create an empty database, e.g. "szakdolgozat"
 - Copy `.env.example` to `.env` and fill in your own values

## Customize configuration

### `.env`
| ENV VAR | Meaning |
| --- | --- |
| PORT | server port (default 3000) |
| JWT_SECRET | long random string for the sign-in tokens |
| DATABASE_HOST | database host |
| DATABASE_PORT | database port |
| DATABASE_NAME | database name |
| DATABASE_USER | database user |
| DATABASE_PASSWORD | database password |
| TEST_DATABASE_NAME | separate database for the API tests (must end with `_test`) |
| ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD | the first admin account |

Never commit the `.env` file.

## Getting started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Run database migrations and seeds:**

   ```bash
   npm run migrate
   npm run seed
   ```

3. **Start the server:**

   ```bash
   npm start
   ```

   The API runs at http://localhost:3000/api, the Swagger documentation at http://localhost:3000/api/docs.

4. **Optional – demo account with 45 days of data:**

   ```bash
   npm run seed:demo
   ```

   Sign in with `demo@catslock.local` / `Demo12345`.

---

## Tests

```bash
npm test          # unit tests
npm run test:api  # API tests on the test database
npm run dev:test  # test server for the Cypress tests
```

---

## Struct

```
backend/
├── controllers/     business logic and database queries
├── routes/          endpoints and JSON schemas
├── lib/             helpers: passwords, time, rewards, errors, rate limit
├── plugins/         sign-in and permission checks
├── dbmigrations/    database schema
├── seeds/           roles, permissions, first admin
├── scripts/         demo data, test server
├── test/            unit tests
├── test-api/        API tests
├── db.js
├── index.js
├── knexfile.js
└── .env.example
```

---
