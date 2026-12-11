import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import { formatInr } from '../utils/format.js';
import PromptModal from '../components/PromptModal.jsx';

export default function AdminPayments() {
  const { t } = useLang();
  const [pay, setPay] = useState(null);
  const [payouts, setPayouts] = useState([]);
  const [payoutTarget, setPayoutTarget] = useState(null);
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const [payRes, payoutRes] = await Promise.all([api.get('/payments'), api.get('/payouts')]);
      setPay(payRes.data.data);
      setPayouts(payoutRes.data.data.items);
    } catch (e) { setMsg(errorText(e)); }
  };

  useEffect(() => { load(); }, []);
  const run = async (fn) => { setMsg(''); try { await fn(); await load(); } catch (e) { setMsg(errorText(e)); } };

  if (!pay) return <main className="wrap">{msg ? <p className="error" role="alert">{msg}</p> : <p>Loading…</p>}</main>;
  const s = pay.summary;
  return (
    <main className="wrap">
      <Link to="/admin">{t('backToVerification')}</Link>
      <h1>{t('paymentsAndPayouts')}</h1>
      {msg && <p className="error" role="alert">{msg}</p>}
      <div className="grid">
        {[['Paid transactions', s.paidCount], ['Gross collected', formatInr(s.grossPaise)], [t('platformCommission'), formatInr(s.commissionPaise)], ['Failed', s.failedCount], ['Refunded', s.refundedCount]].map(([l, v]) => (
          <div className="card" key={l}><small>{l}</small><strong style={{ fontSize: 22 }}>{v}</strong></div>
        ))}
      </div>
      <p><small>Each payment keeps the commission rate set for its service category when checkout started.</small></p>
      <h2>{t('transactions')}</h2>
      <div className="grid">
        {pay.items.map((p) => (
          <div className="card" key={p._id}>
            <strong>{formatInr(p.amountPaise)}</strong> <span className={`badge ${p.status === 'PAID' ? '' : p.status === 'CREATED' ? 'pending' : 'rejected'}`}>{p.status}</span>
            <small>Booking …{String(p.bookingId).slice(-6)} · rate {p.commissionPercentSnapshot ?? 15}% · commission {formatInr(p.commissionPaise)} · share {formatInr(p.professionalSharePaise)}</small>
            {p.refundStatus !== 'NONE' && <small>Refund: {p.refundStatus}{p.refundReason && ` (“${p.refundReason}”)`}</small>}
            {p.refundStatus === 'REQUESTED' && (
              <div className="row">
                <button type="button" className="btn" onClick={() => run(() => api.post(`/payments/${p._id}/refund/decision`, { decision: 'approve' }))}>{t('approveRefund')}</button>
                <button type="button" className="btn ghost" onClick={() => run(() => api.post(`/payments/${p._id}/refund/decision`, { decision: 'reject' }))}>{t('reject')}</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <h2>{t('proPayouts')}</h2>
      <div className="grid">
        {payouts.map((p) => (
          <div className="card" key={p._id}>
            <strong>{p.professionalId?.userId?.name}</strong> <span className={`badge ${p.status === 'PENDING' ? 'pending' : p.status === 'CANCELLED' ? 'rejected' : ''}`}>{p.status}</span>
            <span>{formatInr(p.amountPaise)} of {formatInr(p.grossPaise)}</span>
            {p.status === 'PENDING' && (
              <button type="button" className="btn ghost" onClick={() => setPayoutTarget(p._id)}>
                {t('markAsPaid')}
              </button>
            )}
          </div>
        ))}
      </div>

      <PromptModal
        open={Boolean(payoutTarget)}
        title="Mark payout as paid"
        description="Record the settlement reference for this manual payout."
        inputLabel="Settlement reference (e.g. bank transfer ID)"
        placeholder="NEFT-123456"
        required
        minLength={3}
        confirmLabel="Confirm paid"
        onConfirm={(reference) => {
          const id = payoutTarget;
          setPayoutTarget(null);
          run(() => api.patch(`/payouts/${id}/mark-paid`, { reference }));
        }}
        onClose={() => setPayoutTarget(null)}
      />
    </main>
  );
}
