# Szakdolgozat - Backend

## Before running
 - Download the latest version of PostgreSQL Database (https://www.postgresql.org/download/)
 - Create a database named "Szakdolgozat"
 - Make sure you changed the consts in the db.js and knexfile.js files to mach your own


## Customize configuration

### `database`
| ENV VAR |
| --- |
| DB_NAME |
| DB_USER |
| DB_PASSWORD |
| DB_HOST |
| DB_PORT |

## Getting started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the server:**

   ```bash
   node index.js
   ```

3. **Run database migrations:**

   ```bash
   npx knex migrate:latest
   ```

---

## 📁 Struktúra (részlet)

```
backend/
├── controllers/
│   └── users.js
├── routes/
│   └── user.js
├── dbmigrations/
├── database.js
├── index.js
├── knexfile.js
└── .env
```

---

