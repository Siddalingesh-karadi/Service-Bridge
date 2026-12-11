import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import { formatInr } from '../utils/format.js';

export default function Referrals() {
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get('/referrals/mine')
      .then((response) => setData(response.data.data))
      .catch((requestError) => setError(errorText(requestError)));
  }, []);

  const inviteLink = data && `${window.location.origin}/register?ref=${encodeURIComponent(data.referralCode)}`;

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setError('');
    } catch {
      setCopied(false);
      setError('Copy was unavailable. Select and copy the invitation link above.');
    }
  }

  if (error && !data) return <main className="wrap"><p className="error" role="alert">{error}</p></main>;
  if (!data) return <main className="wrap"><p>Loading referral details…</p></main>;

  return (
    <main className="wrap">
      <Link to="/customer">{t('backToFindingPros')}</Link>
      <h1>{t('referFriend')}</h1>
      <p>{t('referFriendDesc')}</p>

      <section className="card">
        <h2>{t('yourInvite')}</h2>
        <label>{t('referralCode')}<input value={data.referralCode} readOnly /></label>
        <label>{t('shareThisLink')}<input value={inviteLink} readOnly /></label>
        <div className="row">
          <button type="button" className="btn" onClick={copyInvite}>{copied ? t('copied') : t('copyInviteLink')}</button>
          <Link to="/terms">{t('referralTerms')}</Link>
        </div>
        <small>{t('referralCreditNote').replace('{amt}', formatInr(data.rewardPaise))}</small>
      </section>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="grid" style={{ marginTop: 20 }}>
        <div className="card"><small>{t('friendsInvited')}</small><strong style={{ fontSize: 22 }}>{data.summary.total}</strong></div>
        <div className="card"><small>{t('waitingFirstPaid')}</small><strong style={{ fontSize: 22 }}>{data.summary.pending}</strong></div>
        <div className="card"><small>{t('demoCreditEarned')}</small><strong style={{ fontSize: 22 }}>{formatInr(data.summary.demoCreditPaise)}</strong></div>
      </section>

      <h2>{t('yourReferrals')}</h2>
      {data.items.length === 0 ? <p>{t('noReferralsYet')}</p> : (
        <div className="grid">
          {data.items.map((item) => (
            <article className="card" key={item._id}>
              <strong>{t('customerReferral')}</strong>
              <span className={`badge ${item.status === 'PENDING' ? 'pending' : item.status === 'REVERSED' ? 'rejected' : ''}`}>{item.status}</span>
              <small>{t('joinedOn')} {new Date(item.createdAt).toLocaleDateString()}</small>
              {item.status === 'REWARDED' && <small>{t('demoCreditEarned')}: {formatInr(item.rewardPaise)}</small>}
              {item.status === 'REVERSED' && <small>Credit was reversed after the qualifying booking was refunded.</small>}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
