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
| DATABASE_URL | one connection string for a hosted database (only on the server, the DATABASE_* values are not used then) |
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

## Deployment

The live backend runs on [Render](https://render.com/) from the `be/new` branch (root directory: `backend`, build: `npm install`, start: `npm start`).
The database is a free PostgreSQL on [Neon](https://neon.tech/).

Environment variables on Render: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`.

To fill the hosted database, run the migrations and seeds from your own computer with `DATABASE_URL` set only in the terminal (not in `.env`):

```powershell
$env:DATABASE_URL="postgresql://..."
npm run migrate
npm run seed
npm run seed:demo
Remove-Item Env:DATABASE_URL
```

The free server sleeps after 15 minutes without requests, so the first request can take about a minute.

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
