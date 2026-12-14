const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, init } = require('./db');

const app = express();
app.use(express.json());

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const sign = (u) => jwt.sign({ id: u.id, username: u.username }, SECRET, { expiresIn: '8h' });

// make sure tables exist before any request
app.use('/api', async (req, res, next) => {
  try { await init(); next(); }
  catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Cannot reach the database. Check your DB settings in .env.' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username = '', password = '' } = req.body;
  const [rows] = await getPool().query('SELECT * FROM users WHERE username = ?', [username.trim()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: 'Wrong username or password.' });
  res.json({ token: sign(user), user: { username: user.username } });
});

app.post('/api/register', async (req, res) => {
  const username = (req.body.username || '').trim();
  const password = req.body.password || '';
  if (username.length < 3) return res.status(400).json({ error: 'Username needs at least 3 characters.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password needs at least 6 characters.' });
  const [exists] = await getPool().query('SELECT id FROM users WHERE username = ?', [username]);
  if (exists.length) return res.status(409).json({ error: 'That username is taken.' });
  const [r] = await getPool().query('INSERT INTO users (username, password_hash) VALUES (?, ?)', [
    username, await bcrypt.hash(password, 10)
  ]);
  res.status(201).json({ token: sign({ id: r.insertId, username }), user: { username } });
});

// everything below needs a valid login token
app.use('/api/employees', (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ error: 'Session expired. Please sign in again.' }); }
});

const clean = (b) => ({
  name: (b.name || '').trim(),
  email: (b.email || '').trim(),
  role: (b.role || '').trim(),
  department: (b.department || '').trim(),
  status: b.status === 'On leave' ? 'On leave' : 'Active'
});
const valid = (e) => e.name && e.email && e.role && e.department;

app.get('/api/employees', async (req, res) => {
  const [rows] = await getPool().query('SELECT * FROM employees ORDER BY id DESC');
  res.json(rows);
});

app.post('/api/employees', async (req, res) => {
  const e = clean(req.body);
  if (!valid(e)) return res.status(400).json({ error: 'Fill in every field.' });
  const [r] = await getPool().query(
    'INSERT INTO employees (name, email, role, department, status) VALUES (?,?,?,?,?)',
    [e.name, e.email, e.role, e.department, e.status]
  );
  const [rows] = await getPool().query('SELECT * FROM employees WHERE id = ?', [r.insertId]);
  res.status(201).json(rows[0]);
});

app.put('/api/employees/:id', async (req, res) => {
  const e = clean(req.body);
  if (!valid(e)) return res.status(400).json({ error: 'Fill in every field.' });
  await getPool().query(
    'UPDATE employees SET name=?, email=?, role=?, department=?, status=? WHERE id=?',
    [e.name, e.email, e.role, e.department, e.status, req.params.id]
  );
  const [rows] = await getPool().query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Record not found.' });
  res.json(rows[0]);
});

app.delete('/api/employees/:id', async (req, res) => {
  await getPool().query('DELETE FROM employees WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = app;
