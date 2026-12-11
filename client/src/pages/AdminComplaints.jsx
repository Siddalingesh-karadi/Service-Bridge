import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import PromptModal from '../components/PromptModal.jsx';

const STATUSES = ['', 'OPEN', 'UNDER_INVESTIGATION', 'RESOLVED', 'REJECTED'];

export default function AdminComplaints() {
  const { t } = useLang();
  const [status, setStatus] = useState('OPEN');
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');
  const [decisionModal, setDecisionModal] = useState(null); // { id, next }

  const load = useCallback(() => {
    return api.get('/complaints', { params: status ? { status } : {} })
      .then((r) => setItems(r.data.data.items))
      .catch((e) => setMsg(errorText(e)));
  }, [status]);

  useEffect(() => { load(); }, [load]);

  async function move(id, next, decision) {
    setMsg('');
    try { await api.patch(`/complaints/${id}`, { status: next, ...(decision && { decision }) }); await load(); }
    catch (e) { setMsg(errorText(e)); }
  }

  return (
    <main className="wrap">
      <Link to="/admin">{t('backToVerification')}</Link>
      <h1>{t('complaints')}</h1>
      <label style={{ maxWidth: 260 }}>Show<select value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{s ? s.replace('_', ' ').toLowerCase() : 'all'}</option>)}</select></label>
      {msg && <p className="error" role="alert">{msg}</p>}
      {items.length === 0 && <p>{t('noComplaintsStatus')}</p>}
      <div className="grid" style={{ marginTop: 16 }}>
        {items.map((c) => (
          <div className="card" key={c._id}>
            <strong>{c.type.replace('_', ' ')}</strong> <span className={`badge ${c.status === 'OPEN' ? 'pending' : c.status === 'REJECTED' ? 'rejected' : ''}`}>{c.status.replace('_', ' ')}</span>
            <span>{c.description}</span>
            <small>From {c.raisedBy?.name} ({c.raisedByRole}) about {c.againstUserId?.name} · booking …{String(c.bookingId).slice(-6)}</small>
            {c.adminDecision && <small>Decision: {c.adminDecision}</small>}
            {(c.status === 'OPEN' || c.status === 'UNDER_INVESTIGATION') && (
              <div className="row">
                {c.status === 'OPEN' && <button type="button" className="btn ghost" onClick={() => move(c._id, 'UNDER_INVESTIGATION')}>{t('investigate')}</button>}
                <button type="button" className="btn" onClick={() => setDecisionModal({ id: c._id, next: 'RESOLVED' })}>{t('resolve')}</button>
                <button type="button" className="btn ghost" onClick={() => setDecisionModal({ id: c._id, next: 'REJECTED' })}>{t('reject')}</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <small>Refunds for payment disputes are handled on the Payments page.</small>

      <PromptModal
        open={Boolean(decisionModal)}
        title={decisionModal?.next === 'RESOLVED' ? 'Resolve complaint' : 'Reject complaint'}
        description="This note will be visible to the person who raised the complaint."
        inputLabel="Decision note"
        required
        minLength={3}
        confirmLabel={decisionModal?.next === 'RESOLVED' ? 'Resolve' : 'Reject'}
        onConfirm={(decision) => {
          const target = decisionModal;
          setDecisionModal(null);
          move(target.id, target.next, decision);
        }}
        onClose={() => setDecisionModal(null)}
      />
    </main>
  );
}
