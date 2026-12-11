import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function RequestDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState('');
  const load = useCallback(() => api.get(`/service-requests/${id}`).then((r) => setData(r.data.data)).catch((e) => setMsg(errorText(e))), [id]);
  useEffect(() => { load(); }, [load]);
  const run = async (fn, after) => { setMsg(''); try { await fn(); after ? after() : await load(); } catch (e) { setMsg(errorText(e)); } };

  if (!data) return <main className="wrap">{msg ? <p className="error">{msg}</p> : <p>Loading…</p>}</main>;
  const { item, quotations } = data;
  return (
    <main className="wrap">
      <Link to="/customer/requests">{t('backToRequests')}</Link>
      <h1>{item.category} <span className="badge">{item.status}</span></h1>
      <div className="card">
        <p>{item.description}</p>
        {item.photoData && <img src={item.photoData} alt="Uploaded issue" style={{ width: 220, maxWidth: '100%', borderRadius: 10, marginBottom: 8, display: 'block' }} />}
        <small>{item.address} · {item.preferredDate} {item.preferredTime} · {item.urgency}</small>
      </div>
      {msg && <p className="error" role="alert">{msg}</p>}
      <h2>{t('quotations')} ({quotations.length})</h2>
      {quotations.length === 0 && <p>{t('waitingForPros')}</p>}
      <div className="grid">
        {quotations.map((q) => (
          <div className="card" key={q.id}>
            <strong>{q.professional.name}</strong>
            <small>{q.professional.ratingCount ? `★ ${q.professional.ratingAvg} (${t('reviewsCount').replace('{n}', q.professional.ratingCount)})` : t('newNoReviews')}</small>
            <span style={{ fontSize: 24, fontWeight: 700 }}>₹{q.price}</span>
            <span>{t('yearsExp').replace('{n}', q.professional.experienceYears)}{q.etaMinutes != null && ` · ${t('arrivesInMin').replace('{n}', q.etaMinutes)}`}</span>
            {q.message && <small>“{q.message}”</small>}
            <span className="badge">{q.status}</span>
            {item.status === 'open' && q.status === 'submitted' && <button className="btn" onClick={() => run(() => api.post('/bookings', { quotationId: q.id }), () => nav('/bookings'))}>{t('acceptConfirmBooking')}</button>}
          </div>
        ))}
      </div>
      {item.status === 'open' && <p><button className="btn ghost" onClick={() => run(() => api.post(`/service-requests/${id}/cancel`))}>{t('cancelThisRequest')}</button></p>}
    </main>
  );
}
