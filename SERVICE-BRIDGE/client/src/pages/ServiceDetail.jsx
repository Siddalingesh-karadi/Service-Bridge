import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function ServiceDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get(`/categories/${slug}/overview`)
      .then((r) => setData(r.data.data))
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <main className="wrap"><p className="center">Loading service details…</p></main>;
  if (error) {
    return (
      <main className="wrap">
        <Link to="/">← Back to home</Link>
        <p className="error" style={{ marginTop: 12 }}>{error}</p>
      </main>
    );
  }

  const { service, analytics, professionals } = data;

  return (
    <main className="wrap">
      <Link to="/">← Back to home</Link>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 16 }}>
        <div>
          <span className="eyebrow">Service overview</span>
          <h1 style={{ margin: '4px 0 0' }}>{service.name}</h1>
        </div>
        {user?.role === 'customer' ? (
          <Link to="/customer/requests/new" className="btn">Request {service.name}</Link>
        ) : !user ? (
          <Link to="/register" className="btn">Get started</Link>
        ) : null}
      </div>

      {user?.role === 'admin' && analytics && (
        <>
          <h2>Service analytics</h2>
          <div className="grid" style={{ marginBottom: 24 }}>
            <div className="card">
              <small>Approved professionals</small>
              <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{analytics.totalProfessionals}</strong>
            </div>
            <div className="card">
              <small>Available now</small>
              <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{analytics.availableProfessionals}</strong>
            </div>
            <div className="card">
              <small>Completed jobs</small>
              <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{analytics.completedJobs}</strong>
            </div>
            <div className="card">
              <small>Average rating</small>
              <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>
                {analytics.avgRating > 0 ? `${analytics.avgRating} ★` : 'No ratings yet'}
              </strong>
              <small>{analytics.totalReviews} review(s)</small>
            </div>
            <div className="card">
              <small>Avg experience</small>
              <strong style={{ fontSize: 24, display: 'block', marginTop: 4 }}>{analytics.avgExperienceYears} yrs</strong>
            </div>
          </div>
        </>
      )}

      <h2>Professionals ({professionals.length})</h2>
      {professionals.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0 }}>No approved professionals are listed in this service yet.</p>
        </div>
      ) : (
        <div className="grid">
          {professionals.map((p) => (
            <div className="card" key={p.id}>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{p.name}</strong>
                <span className="pill">{p.availability}</span>
              </div>
              <p style={{ margin: '6px 0' }}><small>{p.city} · {p.experienceYears} yrs exp</small></p>
              <p style={{ margin: '4px 0' }}>
                <small>{p.ratingCount > 0 ? `${p.ratingAvg} ★ (${p.ratingCount} reviews)` : 'New professional'}</small>
              </p>
              {p.skills?.length > 0 && <p style={{ margin: '6px 0' }}><small>Skills: {p.skills.join(', ')}</small></p>}
              {p.bio && <p style={{ margin: '6px 0 0' }}><small>{p.bio}</small></p>}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
