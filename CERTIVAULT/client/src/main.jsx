import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Link, NavLink } from 'react-router-dom';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import Verify from './Verify.jsx';
import './style.css';

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

const themes = ['mocha', 'blue'];
const themeNames = { mocha: 'Mocha Mousse', blue: 'Classic Blue' };

function readTheme() {
  const saved = localStorage.getItem('theme');
  return themes.includes(saved) ? saved : 'mocha';
}

function App() {
  const [user, setUser] = useState(readUser);
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const login = ({ token, user }) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
  };
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <BrowserRouter>
      <header>
        <Link to="/" className="brand">CertiVault</Link>
        <nav>
          {themes.map((t) => (
            <button
              key={t}
              className={`swatch ${t}${t === theme ? ' active' : ''}`}
              onClick={() => setTheme(t)}
              title={themeNames[t]}
              aria-label={`${themeNames[t]} theme`}
              aria-pressed={t === theme}
            />
          ))}
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/verify">Verify</NavLink>
          {user && <button onClick={logout}>Log out ({user.name})</button>}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={user ? <Dashboard user={user} onExpired={logout} /> : <Login onLogin={login} />} />
          <Route path="/verify/:id?" element={<Verify />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App />);
