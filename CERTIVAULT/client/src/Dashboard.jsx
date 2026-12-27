import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function Dashboard({ user, onExpired }) {
  const [list, setList] = useState([]);
  const [query, setQuery] = useState('');
  const [qr, setQr] = useState(null);
  const [message, setMessage] = useState('');

  const fail = (err) => (err.message === 'Please log in again' ? onExpired() : setMessage(err.message));
  const load = () => api(`/certificates?q=${encodeURIComponent(query)}`).then(setList).catch(fail);

  useEffect(() => {
    load();
  }, [query]);

  async function upload(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/certificates', { method: 'POST', body: new FormData(form) });
      form.reset();
      setMessage('Certificate issued');
      load();
    } catch (err) {
      fail(err);
    }
  }

  async function download(cert) {
    try {
      const blob = await api(`/certificates/${cert.certificateId}/download`, { blob: true });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = cert.certificateId + ({ 'application/pdf': '.pdf', 'image/png': '.png' }[blob.type] || '.jpg');
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      fail(err);
    }
  }

  const showQr = (id) => api(`/certificates/${id}/qr`).then(setQr).catch(fail);
  const revoke = (id) =>
    window.confirm('Revoke this certificate?') &&
    api(`/certificates/${id}/revoke`, { method: 'PATCH' }).then(load).catch(fail);

  return (
    <>
      {user.role === 'admin' && (
        <form className="card" onSubmit={upload}>
          <h2>Issue certificate</h2>
          <input name="title" placeholder="Certificate title" required />
          <input name="studentEmail" type="email" placeholder="Student email" required />
          <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" required />
          <button>Upload</button>
        </form>
      )}
      {message && <p>{message}</p>}
      <input placeholder="Search by title, ID, name or email" value={query} onChange={(e) => setQuery(e.target.value)} />
      {list.length === 0 && <p>No certificates found.</p>}
      {list.map((c) => (
        <article className="card" key={c.certificateId}>
          <h3>{c.title} {c.revoked && <span className="error">(revoked)</span>}</h3>
          <p>{c.owner?.name} · {c.certificateId} · {new Date(c.issuedAt).toLocaleDateString()}</p>
          <div className="row">
            <button onClick={() => download(c)}>Download</button>
            <button onClick={() => showQr(c.certificateId)}>QR code</button>
            {user.role === 'admin' && !c.revoked && <button onClick={() => revoke(c.certificateId)}>Revoke</button>}
          </div>
        </article>
      ))}
      {qr && (
        <div className="overlay" onClick={() => setQr(null)}>
          <div className="card">
            <img src={qr.image} alt="Verification QR code" />
            <a href={qr.url}>Open verification page</a>
          </div>
        </div>
      )}
    </>
  );
}
