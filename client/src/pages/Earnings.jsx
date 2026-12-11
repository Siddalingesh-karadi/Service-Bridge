import { useEffect, useState } from 'react';
import { api, errorText } from '../api.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import { formatInr } from '../utils/format.js';

export default function Earnings() {
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    api.get('/payouts/mine')
      .then((r) => setData(r.data.data))
      .catch((e) => setMsg(errorText(e)));
  }, []);
  if (!data) return <main className="wrap">{msg ? <p className="error" role="alert">{msg}</p> : <p>Loading…</p>}</main>;
  const s = data.summary;
  return (
    <main className="wrap">
      <h1>{t('earnings')}</h1>
      <div className="grid">
        {[[t('grossAmount'), s.grossPaise], [t('platformCommission'), s.commissionPaise], [t('yourEarnings'), s.netPaise], [t('awaitingPayout'), s.pendingPaise], [t('paidOut'), s.paidPaise]].map(([l, v]) => (
          <div className="card" key={l}><small>{l}</small><strong style={{ fontSize: 22 }}>{formatInr(v || 0)}</strong></div>
        ))}
      </div>
      <h2>{t('transactions')}</h2>
      {data.items.length === 0 && <p>{t('noEarningsYet')}</p>}
      <div className="grid">
        {data.items.map((i) => (
          <div className="card" key={i._id}>
            <strong>{i.bookingId?.requestId?.category}</strong> <span className={`badge ${i.status === 'CANCELLED' ? 'rejected' : i.status === 'PENDING' ? 'pending' : ''}`}>{i.status}</span>
            <span>Gross {formatInr(i.grossPaise)} · Commission {formatInr(i.commissionPaise)}</span>
            <span>You receive {formatInr(i.amountPaise)}</span>
            {i.reference && <small>Settlement ref: {i.reference}</small>}
          </div>
        ))}
      </div>
      <small>Payouts are recorded by the admin in this prototype. Fees and taxes are not modelled.</small>
    </main>
  );
}
