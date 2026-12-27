import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from './api.js';

export default function Verify() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    setError('');
    if (id) api(`/certificates/verify/${encodeURIComponent(id)}`).then(setResult).catch((e) => setError(e.message));
  }, [id]);

  function search(e) {
    e.preventDefault();
    navigate(`/verify/${encodeURIComponent(e.target.code.value.trim())}`);
  }

  async function checkFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    try {
      setError('');
      setResult(await api(`/certificates/verify/${encodeURIComponent(id)}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <h2>Verify a certificate</h2>
      <form onSubmit={search}>
        <input name="code" placeholder="Certificate ID (CV-...)" required />
        <button>Verify</button>
      </form>
      {error && <p className="error">{error}</p>}
      {result && (
        <>
          <h3 className={result.status === 'valid' ? 'ok' : 'error'}>{result.status.toUpperCase()}</h3>
          <p>{result.title}, issued to {result.holder} on {new Date(result.issuedAt).toLocaleDateString()}</p>
          <label>Check that your copy is unaltered: <input type="file" onChange={checkFile} /></label>
          {result.fileMatches === true && <p className="ok">The file matches the original.</p>}
          {result.fileMatches === false && <p className="error">The file does not match the original.</p>}
        </>
      )}
    </div>
  );
}
