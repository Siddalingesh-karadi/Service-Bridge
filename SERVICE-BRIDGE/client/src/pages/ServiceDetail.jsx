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

  const { service, services = [], analytics, professionals } = data;

  return (
    <main className="wrap">
      <Link to="/">← Back to home</Link>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 16 }}>
        <div>
          <span className="eyebrow">Service catalog &amp; professionals</span>
          <h1 style={{ margin: '4px 0 0' }}>{service.name}</h1>
        </div>
        {user?.role === 'customer' && (
          <Link to={`/customer/requests/new?category=${encodeURIComponent(service.slug === 'all' ? '' : service.slug)}`} className="btn">
            Custom request
          </Link>
        )}
        {user?.role === 'admin' && (
          <Link to="/admin/categories" className="btn">Edit prices &amp; images</Link>
        )}
      </div>

      {services.length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <h2>Available services</h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {services.map((item) => (
              <div className="card" key={item._id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 14, textAlign: 'center' }}>
                <div>
                  <div style={{ position: 'relative', height: 112, borderRadius: 12, background: '#f3f6f4', display: 'grid', placeItems: 'center', overflow: 'hidden', marginBottom: 12 }}>
                    {item.imageData ? (
                      <img src={item.imageData} alt={item.name} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--g)' }}>{item.name.slice(0, 2).toUpperCase()}</span>
                    )}
                    {item.etaLabel && (
                      <span style={{
                        position: 'absolute', bottom: 6, background: '#fff', color: '#16745b',
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                        border: '1px solid #dce8e3', boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                      }}>
                        {item.etaLabel}
                      </span>
                    )}
                  </div>
                  <strong style={{ display: 'block', fontSize: 15, marginBottom: 4 }}>{item.name}</strong>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--g-dark)', marginBottom: 10 }}>
                    ₹{Number(item.price).toLocaleString('en-IN')}
                  </div>
                </div>
                {user?.role === 'customer' && (
                  <Link
                    to={`/customer/requests/new?category=${encodeURIComponent(item.categorySlug)}&service=${encodeURIComponent(item.name)}&price=${item.price}`}
                    className="btn"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    Book
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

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
