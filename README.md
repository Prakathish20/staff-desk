# Staff Desk (React + Express + MySQL)

Login page, then full Create / Read / Update / Delete on an `employees` table.
Default account: **admin / admin123** (created automatically on first run). You can also create your own account on the login page.

## Run locally
1. Install Node.js 18+ and MySQL 8 (or use any MySQL-compatible database).
2. Create an empty database:  `CREATE DATABASE staff_desk;`
3. Copy `.env.example` to `.env` and put in your MySQL host, user and password.
4. In this folder run:
   ```
   npm install
   npm run dev
   ```
5. Open http://localhost:5173

Tables and sample data are created automatically on first start (`server/schema.sql` is there for reference).

## Deploy free on Vercel
Vercel cannot host MySQL, so you need a free cloud MySQL first:
- TiDB Cloud Serverless (free, MySQL-compatible) or Aiven free MySQL. Create a database named `staff_desk` and copy host, port, user, password. Set `DB_SSL=true`.

Then:
1. Push this folder to a GitHub repository.
2. On vercel.com choose Add New > Project, import the repo (framework is detected as Vite).
3. Under Environment Variables add: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`.
4. Click Deploy. Your URL will look like `https://your-project.vercel.app`.

Or with the CLI: `npm i -g vercel`, then `vercel` and `vercel --prod`.
