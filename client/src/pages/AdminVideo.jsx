import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { socket } from '../socket.js';
import VideoRoom from './VideoRoom.jsx';

export default function AdminVideo() {
  const [items, setItems] = useState([]);
  const [live, setLive] = useState(null);
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => api.get('/video-verification')
    .then((r) => setItems(r.data.data.items))
    .catch((e) => setMsg(errorText(e)));

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 15000);
    socket.on('notification', load);
    return () => {
      clearInterval(t);
      socket.off('notification', load);
    };
  }, []);

  const run = async (fn) => {
    setMsg('');
    try { await fn(); await load(); }
    catch (e) { setMsg(errorText(e)); }
  };

  return (
    <main className="wrap">
      <Link to="/admin">Back to verification</Link>
      <h1>Video verification</h1>
      {msg && <p className="error" role="alert">{msg}</p>}
      {live && (
        <>
          <VideoRoom sessionId={live} />
          <div className="card">
            <label>Notes (optional)<input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></label>
            <div className="row">
              <button type="button" className="btn" onClick={() => run(async () => { await api.post(`/video-verification/${live}/result`, { result: 'PASSED', notes }); setLive(null); setNotes(''); })}>Record: passed</button>
              <button type="button" className="btn ghost" onClick={() => run(async () => { await api.post(`/video-verification/${live}/result`, { result: 'FAILED', notes }); setLive(null); setNotes(''); })}>Record: failed</button>
              <button type="button" className="btn ghost" onClick={() => run(async () => { await api.post(`/video-verification/${live}/cancel`); setLive(null); setNotes(''); })}>Cancel session</button>
            </div>
            <small>After recording a pass, approve the professional on the verification page.</small>
          </div>
        </>
      )}
      <div className="grid">
        {items.map((i) => (
          <div className="card" key={i._id}>
            <strong>{i.professionalId?.userId?.name}</strong>
            <span className={`badge ${i.status === 'REQUESTED' ? 'pending' : i.result === 'FAILED' ? 'rejected' : ''}`}>{i.status}{i.status === 'COMPLETED' && `: ${i.result}`}</span>
            <small>{i.professionalId?.categories?.join(', ')}</small>
            {i.status === 'REQUESTED' && (
              <div className="row">
                <button type="button" className="btn" onClick={() => run(async () => { await api.post(`/video-verification/${i._id}/start`); setLive(i._id); })}>Start call</button>
                <button type="button" className="btn ghost" onClick={() => run(() => api.post(`/video-verification/${i._id}/cancel`))}>Cancel</button>
              </div>
            )}
            {i.status === 'LIVE' && live !== i._id && (
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => setLive(i._id)}>Rejoin call</button>
                <button type="button" className="btn ghost" onClick={() => run(() => api.post(`/video-verification/${i._id}/cancel`))}>Close stale</button>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && <p>No requests yet.</p>}
      </div>
    </main>
  );
}
