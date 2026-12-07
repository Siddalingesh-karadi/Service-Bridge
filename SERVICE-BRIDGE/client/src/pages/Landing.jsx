import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { api } from '../api.js';

const services = [
  { label: 'Plumbing', slug: 'plumbing' },
  { label: 'Electrical', slug: 'electrical' },
  { label: 'Carpentry', slug: 'carpentry' },
  { label: 'Painting', slug: 'painting' },
  { label: 'AC install and repair', slug: 'ac-repair' },
  { label: 'Home cleaning', slug: 'home-cleaning' },
  { label: 'Appliance repair', slug: 'appliance-repair' },
  { label: 'More services', slug: 'all' },
];
const customerSteps = [
  ['Describe your problem', 'Choose a category, add details and your address.'],
  ['Compare quotations', 'Professionals send prices; you compare and choose.'],
  ['Confirm with OTP', 'Work starts and ends only with OTP confirmation.'],
  ['Pay and review', 'Pay online and rate your professional.'],
];
const proSteps = [
  ['Browse nearby requests', 'View open customer requests within 25 km matching your skills.'],
  ['Send your quotation', 'Quote your price, arrival time, and message to get booked.'],
  ['Verify arrival & completion', 'Confirm work start and completion using the customer’s OTP.'],
  ['Track earnings & reviews', 'Monitor your net payouts, completed jobs, and customer ratings.'],
];

export default function Landing() {
  const { user } = useAuth();
  const [proStats, setProStats] = useState(null);

  useEffect(() => {
    if (user?.role !== 'professional') {
      setProStats(null);
      return;
    }
    Promise.all([api.get('/payouts/mine'), api.get('/bookings/mine')])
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
  }, [user]);

  const inr = (paise = 0) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

  return (
    <main>
      <section className="hero wrap">
        <span className="pill">Shivamogga and Bengaluru</span>
        <h1>{user?.role === 'professional' ? 'Grow your service business, one booking at a time.' : 'Trusted local help for your home, one booking away.'}</h1>
        <p>{user?.role === 'professional'
          ? 'Browse nearby customer requests, send competitive quotations, and confirm every job with a secure OTP.'
          : 'Find verified independent professionals, compare quotations, and confirm every visit with a secure OTP.'}</p>
        {user ? (
          <div className="row"><Link to="/dashboard" className="btn">Go to Dashboard</Link></div>
        ) : (
          <div className="row"><Link to="/register" className="btn">Get started</Link><Link to="/login" className="btn ghost">Log in</Link></div>
        )}
      </section>
      {user?.role === 'professional' ? (
        <section className="wrap">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>Your work &amp; earnings</h2>
            <Link to="/professional/earnings">View full earnings →</Link>
          </div>
          {!proStats ? (
            <p><small>Loading your analytics…</small></p>
          ) : (
            <div className="grid">
              <div className="card">
                <small>Total earned (net)</small>
                <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{inr(proStats.netPaise)}</strong>
                <small>Paid: {inr(proStats.paidPaise)} · Pending: {inr(proStats.pendingPaise)}</small>
              </div>
              <div className="card">
                <small>Completed jobs</small>
                <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{proStats.completedCount}</strong>
                <small><Link to="/bookings">View bookings</Link></small>
              </div>
              <div className="card">
                <small>Last worked</small>
                {proStats.lastJob ? (
                  <>
                    <strong style={{ display: 'block', marginTop: 4 }}>
                      {proStats.lastJob.requestId?.category || 'Service job'} ({proStats.lastJob.status.replace('_', ' ')})
                    </strong>
                    <small style={{ display: 'block', marginTop: 4 }}>
                      {proStats.lastJob.requestId?.address || 'Address unavailable'}
                    </small>
                    <small>
                      {proStats.lastJob.requestId?.preferredDate} · {inr(proStats.lastJob.amountPaise)}
                    </small>
                  </>
                ) : (
                  <p style={{ margin: '6px 0 0' }}><small>No jobs worked yet. <Link to="/professional/requests">Browse requests</Link></small></p>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="wrap">
          <h2>Services</h2>
          <div className="grid">
            {services.map((s) => (
              <Link className="card" key={s.slug} to={user ? `/services/${s.slug}` : '/login'} style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
                <strong>{s.label}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}
      {user?.role !== 'admin' && (
        <section className="band">
          <div className="wrap">
            <h2>{user?.role === 'professional' ? 'Your workflow' : 'How it works'}</h2>
            <div className="grid">
              {(user?.role === 'professional' ? proSteps : customerSteps).map(([t, d], i) => (
                <div className="card" key={t}><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></div>
              ))}
            </div>
          </div>
        </section>
      )}
      <footer
  className="foot"
  style={{ padding: '10px 16px', fontSize: '12px', lineHeight: 1.35 }}
>
  ServiceBridge · PESITM, Shivamogga
  <br />
  <p style={{ margin: '2px 0' }}>Contact: servicebridge57@gmail.com</p>
  © {new Date().getFullYear()} ServiceBridge. All rights reserved.
</footer>
    </main>
  );
}
