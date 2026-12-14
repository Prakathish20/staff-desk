const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

let pool;
let ready;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'staff_desk',
      waitForConnections: true,
      connectionLimit: 5,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined
    });
  }
  return pool;
}

// Creates tables and a default admin user the first time the app runs.
function init() {
  if (!ready) {
    ready = (async () => {
      const p = getPool();
      await p.query(`CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(60) NOT NULL UNIQUE,
        password_hash VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
      await p.query(`CREATE TABLE IF NOT EXISTS employees (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(120) NOT NULL,
        role VARCHAR(80) NOT NULL,
        department VARCHAR(80) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
      const [u] = await p.query('SELECT COUNT(*) AS c FROM users');
      if (u[0].c === 0) {
        await p.query('INSERT INTO users (username, password_hash) VALUES (?, ?)', [
          'admin',
          await bcrypt.hash('admin123', 10)
        ]);
      }
      const [e] = await p.query('SELECT COUNT(*) AS c FROM employees');
      if (e[0].c === 0) {
        await p.query(
          'INSERT INTO employees (name, email, role, department, status) VALUES ?',
          [[
            ['Meera Krishnan', 'meera@example.com', 'Product Designer', 'Design', 'Active'],
            ['Arjun Rao', 'arjun@example.com', 'Backend Engineer', 'Engineering', 'Active'],
            ['Sana Iqbal', 'sana@example.com', 'People Partner', 'HR', 'On leave']
          ]]
        );
      }
    })().catch((err) => { ready = null; throw err; });
  }
  return ready;
}

module.exports = { getPool, init };
