import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';
import { api } from '../api.js';
import { formatInr } from '../utils/format.js';

const services = [
  { key: 'plumbing', slug: 'plumbing' },
  { key: 'electrical', slug: 'electrical' },
  { key: 'carpentry', slug: 'carpentry' },
  { key: 'painting', slug: 'painting' },
  { key: 'acRepair', slug: 'ac-repair' },
  { key: 'homeCleaning', slug: 'home-cleaning' },
  { key: 'applianceRepair', slug: 'appliance-repair' },
  { key: 'moreServices', slug: 'all' },
];

export default function Landing() {
  const { user } = useAuth();
  const { t } = useLang();
  const [proStats, setProStats] = useState(null);

  const customerSteps = [
    [t('cStep1T'), t('cStep1D')],
    [t('cStep2T'), t('cStep2D')],
    [t('cStep3T'), t('cStep3D')],
    [t('cStep4T'), t('cStep4D')],
  ];
  const proSteps = [
    [t('pStep1T'), t('pStep1D')],
    [t('pStep2T'), t('pStep2D')],
    [t('pStep3T'), t('pStep3D')],
    [t('pStep4T'), t('pStep4D')],
  ];

  useEffect(() => {
    if (user?.role !== 'professional') {
      setProStats(null);
      return undefined;
    }
    const controller = new AbortController();
    Promise.all([
      api.get('/payouts/mine', { signal: controller.signal }),
      api.get('/bookings/mine', { signal: controller.signal }),
    ])
      .then(([payRes, bookRes]) => {
        const summary = payRes.data.data.summary || {};
        const bookings = bookRes.data.data.items || [];
        const completed = bookings.filter((b) => b.status === 'COMPLETED');
        const lastJob = completed[0] || bookings[0] || null;
        setProStats({
          netPaise: summary.netPaise || 0,
          pendingPaise: summary.pendingPaise || 0,
          paidPaise: summary.paidPaise || 0,
          completedCount: completed.length,
          lastJob,
        });
      })
      .catch(() => setProStats(null));
    return () => controller.abort();
  }, [user]);

  return (
    <main>
      <section className="hero wrap">
        <span className="pill">{t('cities')}</span>
        <h1>{user?.role === 'professional' ? t('heroTitlePro') : t('heroTitleCustomer')}</h1>
        <p>{user?.role === 'professional' ? t('heroSubPro') : t('heroSubCustomer')}</p>
        {user ? (
          <div className="row"><Link to="/dashboard" className="btn">{t('goToDashboard')}</Link></div>
        ) : (
          <div className="row"><Link to="/register" className="btn">{t('getStarted')}</Link><Link to="/login" className="btn ghost">{t('login')}</Link></div>
        )}
      </section>
      {user?.role === 'professional' ? (
        <section className="wrap">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>{t('yourWorkEarnings')}</h2>
            <Link to="/professional/earnings">{t('viewFullEarnings')}</Link>
          </div>
          {!proStats ? (
            <p><small>Loading…</small></p>
          ) : (
            <div className="grid">
              <div className="card">
                <small>{t('totalEarnedNet')}</small>
                <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{formatInr(proStats.netPaise, { decimals: 0 })}</strong>
                <small>{t('paid')}: {formatInr(proStats.paidPaise, { decimals: 0 })} · {t('pending')}: {formatInr(proStats.pendingPaise, { decimals: 0 })}</small>
              </div>
              <div className="card">
                <small>{t('completedJobs')}</small>
                <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{proStats.completedCount}</strong>
                <small><Link to="/bookings">{t('viewBookings')}</Link></small>
              </div>
              <div className="card">
                <small>{t('lastWorked')}</small>
                {proStats.lastJob ? (
                  <>
                    <strong style={{ display: 'block', marginTop: 4 }}>
                      {proStats.lastJob.requestId?.category || 'Service job'} ({proStats.lastJob.status.replace('_', ' ')})
                    </strong>
                    <small style={{ display: 'block', marginTop: 4 }}>
                      {proStats.lastJob.requestId?.address || '-'}
                    </small>
                    <small>
                      {proStats.lastJob.requestId?.preferredDate} · {formatInr(proStats.lastJob.amountPaise, { decimals: 0 })}
                    </small>
                  </>
                ) : (
                  <p style={{ margin: '6px 0 0' }}><small>{t('noJobsYet')} <Link to="/professional/requests">{t('browseRequests')}</Link></small></p>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="wrap">
          <h2>{t('servicesHeading')}</h2>
          <div className="grid">
            {services.map((s) => (
              <Link className="card" key={s.slug} to={user ? `/services/${s.slug}` : '/login'} style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
                <strong>{t(s.key)}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}
      {user?.role !== 'admin' && (
        <section className="band">
          <div className="wrap">
            <h2>{user?.role === 'professional' ? t('yourWorkflow') : t('howItWorks')}</h2>
            <div className="grid">
              {(user?.role === 'professional' ? proSteps : customerSteps).map(([title, desc], i) => (
                <div className="card" key={i}><span className="num">{i + 1}</span><h3>{title}</h3><p>{desc}</p></div>
              ))}
            </div>
          </div>
        </section>
      )}
      <footer
        className="foot"
        style={{ padding: '10px 16px', fontSize: '12px', lineHeight: 1.35 }}
      >
        {t('footerCollege')}
        <br />
        <p style={{ margin: '2px 0' }}>{t('contactLabel')}: servicebridge57@gmail.com</p>
        © {new Date().getFullYear()} ServiceBridge. {t('allRightsReserved')}
      </footer>
    </main>
  );
}
