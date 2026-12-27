import { useState } from 'react';
import { api } from './api.js';

export default function Login({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const body = Object.fromEntries(new FormData(e.target));
    try {
      onLogin(await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="home">
      <div className="ticker">
        <strong>IMPORTANT</strong>
        <div><p>Verify any certificate with its ID or QR code. No login is needed to verify.</p></div>
      </div>

      <section className="updates">
        <h1>How it works</h1>
        <ul>
          <li>Students register with their email</li>
          <li>The admin issues certificates to them</li>
          <li>Students view and download their own</li>
          <li>Each certificate has a QR code</li>
          <li>Anyone can check if a file was altered</li>
        </ul>
      </section>

      <div className="split">
        <form onSubmit={submit}>
          <h2>{isNew ? 'SIGN UP' : 'LOGIN'}</h2>
          {isNew && <label>Full name<input name="name" required /></label>}
          <label>Email<input name="email" type="email" required /></label>
          <label>Password<input name="password" type="password" minLength={8} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button>{isNew ? 'Register' : 'Login'}</button>
          <button type="button" className="link" onClick={() => { setIsNew(!isNew); setError(''); }}>
            {isNew ? 'Already have an account? Log in' : "Don't have an account? Sign up"}
          </button>
        </form>
        <aside>
          <h3>CERTIVAULT</h3>
          <p>Digital certificates</p>
          <p>Secure and verifiable</p>
        </aside>
      </div>
    </div>
  );
}
