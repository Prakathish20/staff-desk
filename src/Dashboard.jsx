import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from './api';

const blank = { name: '', email: '', role: '', department: '', status: 'Active' };

export default function Dashboard({ user, onLogout }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null | record (id absent = new)
  const [removing, setRemoving] = useState(null);
  const [toast, setToast] = useState('');

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const guard = (err) => { if (err.status === 401) onLogout(); else notify(err.message); };

  useEffect(() => {
    api('/employees').then(setRows).catch(guard).finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => {
    const s = q.toLowerCase();
    return rows.filter((r) => [r.name, r.email, r.role, r.department].join(' ').toLowerCase().includes(s));
  }, [rows, q]);

  const stats = {
    total: rows.length,
    active: rows.filter((r) => r.status === 'Active').length,
    depts: new Set(rows.map((r) => r.department)).size
  };

  const save = async (rec) => {
    try {
      if (rec.id) {
        const u = await api(`/employees/${rec.id}`, { method: 'PUT', body: rec });
        setRows((rs) => rs.map((r) => (r.id === u.id ? u : r)));
        notify('Record updated');
      } else {
        const c = await api('/employees', { method: 'POST', body: rec });
        setRows((rs) => [c, ...rs]);
        notify('Record added');
      }
      setEditing(null);
    } catch (e) { guard(e); }
  };

  const remove = async () => {
    try {
      await api(`/employees/${removing.id}`, { method: 'DELETE' });
      setRows((rs) => rs.filter((r) => r.id !== removing.id));
      setRemoving(null);
      notify('Record deleted');
    } catch (e) { guard(e); }
  };

  return (
    <div className="shell">
      <header className="top">
        <h2>Staff Desk</h2>
        <div className="who">
          <span className="avatar">{user[0].toUpperCase()}</span>
          <span>{user}</span>
          <button className="btn ghost" onClick={onLogout}>Sign out</button>
        </div>
      </header>

      <div className="stats">
        {[['People', stats.total], ['Active now', stats.active], ['Departments', stats.depts]].map(([l, v], i) => (
          <motion.div key={l} className="card stat" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
            <b>{v}</b><span>{l}</span>
          </motion.div>
        ))}
      </div>

      <motion.section className="card table-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <div className="bar">
          <input className="search" placeholder="Search by name, role or department" value={q} onChange={(e) => setQ(e.target.value)} />
          <motion.button className="btn primary" whileTap={{ scale: 0.96 }} onClick={() => setEditing({ ...blank })}>
            Add person
          </motion.button>
        </div>

        <div className="scroll">
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Status</th><th /></tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
                {shown.map((r) => (
                  <motion.tr key={r.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.3 }}>
                    <td><div className="nm"><span className="avatar sm">{r.name[0]}</span><div><b>{r.name}</b><small>{r.email}</small></div></div></td>
                    <td>{r.role}</td>
                    <td>{r.department}</td>
                    <td><span className={`pill ${r.status === 'Active' ? 'ok' : 'warn'}`}>{r.status}</span></td>
                    <td className="act">
                      <button className="btn ghost sm" onClick={() => setEditing(r)}>Edit</button>
                      <button className="btn danger sm" onClick={() => setRemoving(r)}>Delete</button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {!loading && shown.length === 0 && (
            <p className="empty">{q ? 'No one matches that search.' : 'No records yet. Select Add person to create the first one.'}</p>
          )}
        </div>
      </motion.section>

      <AnimatePresence>
        {editing && <FormModal key="f" initial={editing} onSave={save} onClose={() => setEditing(null)} />}
        {removing && (
          <Modal key="d" onClose={() => setRemoving(null)}>
            <h3>Delete {removing.name}?</h3>
            <p className="muted">This removes the record from the database and can’t be undone.</p>
            <div className="row end">
              <button className="btn ghost" onClick={() => setRemoving(null)}>Keep record</button>
              <button className="btn danger solid" onClick={remove}>Delete record</button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
      <motion.div className="card modal" initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: 0.95 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }} onMouseDown={(e) => e.stopPropagation()}>
        {children}
      </motion.div>
    </motion.div>
  );
}

function FormModal({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal onClose={onClose}>
      <h3>{f.id ? 'Edit record' : 'Add person'}</h3>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
        <label>Full name<input value={f.name} onChange={set('name')} required autoFocus /></label>
        <label>Email<input type="email" value={f.email} onChange={set('email')} required /></label>
        <div className="row">
          <label>Role<input value={f.role} onChange={set('role')} required /></label>
          <label>Department<input value={f.department} onChange={set('department')} required /></label>
        </div>
        <label>Status
          <select value={f.status} onChange={set('status')}><option>Active</option><option>On leave</option></select>
        </label>
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary">{f.id ? 'Save changes' : 'Add person'}</button>
        </div>
      </form>
    </Modal>
  );
}
