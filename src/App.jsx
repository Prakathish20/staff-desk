import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem('user'));

  const signIn = (token, name) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', name);
    setUser(name);
  };
  const signOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <>
      <div className="bg" aria-hidden="true"><i /><i /><i /></div>
      <AnimatePresence mode="wait">
        <motion.div
          key={user ? 'app' : 'login'}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -24, scale: 0.98 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {user ? <Dashboard user={user} onLogout={signOut} /> : <Login onAuth={signIn} />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
