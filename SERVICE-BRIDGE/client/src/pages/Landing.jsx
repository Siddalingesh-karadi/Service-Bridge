import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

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
const steps = [
  ['Describe your problem', 'Choose a category, add details and your address.'],
  ['Compare quotations', 'Professionals send prices; you compare and choose.'],
  ['Confirm with OTP', 'Work starts and ends only with OTP confirmation.'],
  ['Pay and review', 'Pay online and rate your professional.'],
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <main>
      <section className="hero wrap">
        <span className="pill">Shivamogga and Bengaluru</span>
        <h1>Trusted local help for your home, one booking away.</h1>
        <p>Find verified independent professionals, compare quotations, and confirm every visit with a secure OTP.</p>
        {user ? (
          <div className="row"><Link to="/dashboard" className="btn">Go to Dashboard</Link></div>
        ) : (
          <div className="row"><Link to="/register" className="btn">Get started</Link><Link to="/login" className="btn ghost">Log in</Link></div>
        )}
      </section>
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
      <section className="band">
        <div className="wrap">
          <h2>How it works</h2>
          <div className="grid">{steps.map(([t, d], i) => <div className="card" key={t}><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
        </div>
      </section>
      <footer
  className="foot"
  style={{ padding: '10px 16px', fontSize: '12px', lineHeight: 1.35 }}
>
  ServiceBridge · Academic prototype · PESITM, Shivamogga
  <br />
  <p style={{ margin: '2px 0' }}>Contact: service@gmail.com</p>
  <p style={{ margin: '2px 0' }}>+1234567890</p>
  © {new Date().getFullYear()} ServiceBridge. All rights reserved.
</footer>
    </main>
  );
}
