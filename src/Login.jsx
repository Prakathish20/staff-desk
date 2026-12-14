import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from './api';

export default function Login({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const d = await api(mode === 'login' ? '/login' : '/register', { method: 'POST', body: form });
      onAuth(d.token, d.user.username);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <section className="login-intro">
        <h1>Staff Desk</h1>
        <p>Keep your team records in one place. Add people, update their details, and remove them when they leave.</p>
      </section>

      <form className="card login-card" onSubmit={submit}>
        <div className="tabs">
          {['login', 'register'].map((m) => (
            <button type="button" key={m} className={mode === m ? 'on' : ''} onClick={() => { setMode(m); setError(''); }}>
              {m === 'login' ? 'Sign in' : 'Create account'}
              {mode === m && <motion.span layoutId="tab" className="tab-pill" />}
            </button>
          ))}
        </div>

        <label>Username
          <input value={form.username} onChange={set('username')} autoComplete="username" required autoFocus />
        </label>
        <label>Password
          <input type="password" value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
        </label>

        <AnimatePresence>
          {error && (
            <motion.p className="error" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <motion.button className="btn primary wide" whileTap={{ scale: 0.97 }} disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </motion.button>
        {mode === 'login' && <small className="hint">Demo account: admin / admin123</small>}
      </form>
    </main>
  );
}
