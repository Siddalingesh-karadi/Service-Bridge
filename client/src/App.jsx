import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { useLang } from './i18n/LanguageContext.jsx';
import Brand from './Brand.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotificationBell from './pages/NotificationBell.jsx';
import InstallAppButton from './components/InstallAppButton.jsx';

const ServiceDetail = lazy(() => import('./pages/ServiceDetail.jsx'));
const ProfessionalHome = lazy(() => import('./pages/ProfessionalHome.jsx'));
const AdminHome = lazy(() => import('./pages/AdminHome.jsx'));
const CustomerHome = lazy(() => import('./pages/CustomerHome.jsx'));
const AdminCategories = lazy(() => import('./pages/AdminCategories.jsx'));
const AdminAddProfessional = lazy(() => import('./pages/AdminAddProfessional.jsx'));
const NewRequest = lazy(() => import('./pages/NewRequest.jsx'));
const MyRequests = lazy(() => import('./pages/MyRequests.jsx'));
const RequestDetail = lazy(() => import('./pages/RequestDetail.jsx'));
const ProfessionalRequests = lazy(() => import('./pages/ProfessionalRequests.jsx'));
const Bookings = lazy(() => import('./pages/Bookings.jsx'));
const Earnings = lazy(() => import('./pages/Earnings.jsx'));
const AdminPayments = lazy(() => import('./pages/AdminPayments.jsx'));
const AdminVideo = lazy(() => import('./pages/AdminVideo.jsx'));
const ProfessionalReviews = lazy(() => import('./pages/ProfessionalReviews.jsx'));
const AdminComplaints = lazy(() => import('./pages/AdminComplaints.jsx'));
const AdminAnalytics = lazy(() => import('./pages/AdminAnalytics.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Referrals = lazy(() => import('./pages/Referrals.jsx'));
const Terms = lazy(() => import('./pages/Terms.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

function Nav() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLang();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    closeBtnRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    menuBtnRef.current?.focus();
  };

  const linkStyle = (active) => ({
    display: 'block',
    padding: '10px 14px',
    borderRadius: 10,
    fontWeight: 600,
    color: active ? 'var(--g-dark)' : 'var(--ink)',
    background: active ? 'var(--gl)' : 'transparent',
    textDecoration: 'none',
  });

  return (
    <>
      <header className="nav">
        <div className="row" style={{ gap: 10 }}>
          <button
            ref={menuBtnRef}
            type="button"
            className="btn ghost"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            style={{ width: 44, height: 44, minWidth: 44, padding: 0, justifyContent: 'center' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <Brand />
        </div>
        <div className="row" style={{ gap: 8, alignItems: 'center', marginLeft: 'auto', flexShrink: 0, flexWrap: 'nowrap' }}>
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            style={{
              width: 'auto',
              maxWidth: 108,
              height: 44,
              minHeight: 44,
              padding: '0 8px',
              borderRadius: 12,
              border: '1px solid var(--bd)',
              background: '#fff',
              color: 'var(--ink)',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <option value="en">English</option>
            <option value="kn">ಕನ್ನಡ</option>
            <option value="hi">हिन्दी</option>
          </select>
          {user ? (
            <NotificationBell />
          ) : (
            <>
              <Link to="/login">{t('login')}</Link>
              <Link to="/register" className="btn">{t('signup')}</Link>
            </>
          )}
        </div>
      </header>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation sidebar"
          onClick={close}
          style={{
            position: 'fixed', inset: 0, zIndex: 90,
            background: 'rgba(16, 42, 35, 0.42)',
            display: 'flex',
          }}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 280, maxWidth: '85vw', height: '100%',
              background: '#ffffff', padding: 20,
              boxShadow: '12px 0 40px rgba(16, 42, 35, 0.16)',
              display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto',
            }}
          >
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Brand compact />
              <button ref={closeBtnRef} type="button" className="btn ghost" onClick={close} aria-label="Close menu" style={{ padding: '6px 10px' }}>✕</button>
            </div>

            <Link to="/" style={linkStyle(pathname === '/')} onClick={() => setOpen(false)}>{t('home')}</Link>
            {user ? (
              <>
                <Link to="/dashboard" style={linkStyle(pathname === '/dashboard' || pathname === `/${user.role}`)} onClick={() => setOpen(false)}>{t('dashboard')}</Link>
                {user.role === 'customer' && <Link to="/customer/requests" style={linkStyle(pathname.startsWith('/customer/requests'))} onClick={() => setOpen(false)}>{t('myRequests')}</Link>}
                {user.role === 'customer' && <Link to="/customer/referrals" style={linkStyle(pathname === '/customer/referrals')} onClick={() => setOpen(false)}>{t('referFriend')}</Link>}
                {user.role === 'professional' && <Link to="/professional/requests" style={linkStyle(pathname === '/professional/requests')} onClick={() => setOpen(false)}>{t('requests')}</Link>}
                {user.role === 'professional' && <Link to="/professional/earnings" style={linkStyle(pathname === '/professional/earnings')} onClick={() => setOpen(false)}>{t('earnings')}</Link>}
                {user.role === 'professional' && <Link to="/professional/reviews" style={linkStyle(pathname === '/professional/reviews')} onClick={() => setOpen(false)}>{t('reviews')}</Link>}
                {(user.role === 'customer' || user.role === 'professional') && <Link to="/bookings" style={linkStyle(pathname === '/bookings')} onClick={() => setOpen(false)}>{t('bookings')}</Link>}
                <Link to="/notifications" style={linkStyle(pathname === '/notifications')} onClick={() => setOpen(false)}>{t('notifications')}</Link>
                <Link to="/profile" style={linkStyle(pathname === '/profile')} onClick={() => setOpen(false)}>{t('profile')}</Link>
                <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--bd)', display: 'grid', gap: 8 }}>
                  <InstallAppButton />
                  <button type="button" className="btn ghost" style={{ justifyContent: 'center' }} onClick={() => { setOpen(false); logout(); }}>{t('logout')}</button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" style={linkStyle(pathname === '/login')} onClick={() => setOpen(false)}>{t('login')}</Link>
                <Link to="/register" style={linkStyle(pathname === '/register')} onClick={() => setOpen(false)}>{t('signup')}</Link>
                <Link to="/terms" style={linkStyle(pathname === '/terms')} onClick={() => setOpen(false)}>{t('terms')}</Link>
                <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--bd)' }}>
                  <InstallAppButton />
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export default function App() {
  return (
    <>
      <Nav />
      <Suspense fallback={<p className="center">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/services/:slug" element={<ProtectedRoute><ServiceDetail /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/customer" element={<ProtectedRoute roles={['customer']}><CustomerHome /></ProtectedRoute>} />
          <Route path="/customer/referrals" element={<ProtectedRoute roles={['customer']}><Referrals /></ProtectedRoute>} />
          <Route path="/professional" element={<ProtectedRoute roles={['professional']}><ProfessionalHome /></ProtectedRoute>} />
          <Route path="/admin/categories" element={<ProtectedRoute roles={['admin']}><AdminCategories /></ProtectedRoute>} />
          <Route path="/admin/professionals/new" element={<ProtectedRoute roles={['admin']}><AdminAddProfessional /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminHome /></ProtectedRoute>} />
          <Route path="/customer/requests/new" element={<ProtectedRoute roles={['customer']}><NewRequest /></ProtectedRoute>} />
          <Route path="/customer/requests/:id" element={<ProtectedRoute roles={['customer']}><RequestDetail /></ProtectedRoute>} />
          <Route path="/customer/requests" element={<ProtectedRoute roles={['customer']}><MyRequests /></ProtectedRoute>} />
          <Route path="/professional/requests" element={<ProtectedRoute roles={['professional']}><ProfessionalRequests /></ProtectedRoute>} />
          <Route path="/professional/earnings" element={<ProtectedRoute roles={['professional']}><Earnings /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute roles={['admin']}><AdminPayments /></ProtectedRoute>} />
          <Route path="/admin/video" element={<ProtectedRoute roles={['admin']}><AdminVideo /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/professional/reviews" element={<ProtectedRoute roles={['professional']}><ProfessionalReviews /></ProtectedRoute>} />
          <Route path="/admin/complaints" element={<ProtectedRoute roles={['admin']}><AdminComplaints /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute roles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
          <Route path="/bookings" element={<ProtectedRoute roles={['customer', 'professional']}><Bookings /></ProtectedRoute>} />
          <Route
            path="*"
            element={
              <main className="wrap narrow center">
                <div className="card">
                  <h1>404</h1>
                  <p>Page not found.</p>
                  <Link to="/" className="btn">Back to home</Link>
                </div>
              </main>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
}
