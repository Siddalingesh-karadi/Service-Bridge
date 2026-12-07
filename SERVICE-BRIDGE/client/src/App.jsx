import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Brand from './Brand.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Landing from './pages/Landing.jsx';
import ServiceDetail from './pages/ServiceDetail.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import RoleHome from './pages/RoleHome.jsx';
import ProfessionalHome from './pages/ProfessionalHome.jsx';
import AdminHome from './pages/AdminHome.jsx';
import CustomerHome from './pages/CustomerHome.jsx';
import AdminCategories from './pages/AdminCategories.jsx';
import AdminAddProfessional from './pages/AdminAddProfessional.jsx';
import NewRequest from './pages/NewRequest.jsx';
import MyRequests from './pages/MyRequests.jsx';
import RequestDetail from './pages/RequestDetail.jsx';
import ProfessionalRequests from './pages/ProfessionalRequests.jsx';
import Bookings from './pages/Bookings.jsx';
import Earnings from './pages/Earnings.jsx';
import AdminPayments from './pages/AdminPayments.jsx';
import AdminVideo from './pages/AdminVideo.jsx';
import ProfessionalReviews from './pages/ProfessionalReviews.jsx';
import AdminComplaints from './pages/AdminComplaints.jsx';
import AdminAnalytics from './pages/AdminAnalytics.jsx';
import Notifications from './pages/Notifications.jsx';
import NotificationBell from './pages/NotificationBell.jsx';
import Referrals from './pages/Referrals.jsx';
import Terms from './pages/Terms.jsx';
import Profile from './pages/Profile.jsx';
import InstallAppButton from './components/InstallAppButton.jsx';

function Nav() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  const close = () => setOpen(false);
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
            type="button"
            className="btn ghost"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            style={{ padding: '8px 10px', minWidth: 40 }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <Brand />
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/" className="btn ghost">Home</Link>
          {user ? (
            <NotificationBell />
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register" className="btn">Sign up</Link>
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
              <button type="button" className="btn ghost" onClick={close} aria-label="Close menu" style={{ padding: '6px 10px' }}>✕</button>
            </div>

            <Link to="/" style={linkStyle(pathname === '/')} onClick={close}>Home</Link>
            {user ? (
              <>
                <Link to="/dashboard" style={linkStyle(pathname === '/dashboard' || pathname === `/${user.role}`)} onClick={close}>Dashboard</Link>
                {user.role === 'customer' && <Link to="/customer/requests" style={linkStyle(pathname.startsWith('/customer/requests'))} onClick={close}>My requests</Link>}
                {user.role === 'customer' && <Link to="/customer/referrals" style={linkStyle(pathname === '/customer/referrals')} onClick={close}>Refer a friend</Link>}
                {user.role === 'professional' && <Link to="/professional/requests" style={linkStyle(pathname === '/professional/requests')} onClick={close}>Requests</Link>}
                {user.role === 'professional' && <Link to="/professional/earnings" style={linkStyle(pathname === '/professional/earnings')} onClick={close}>Earnings</Link>}
                {user.role === 'professional' && <Link to="/professional/reviews" style={linkStyle(pathname === '/professional/reviews')} onClick={close}>Reviews</Link>}
                {(user.role === 'customer' || user.role === 'professional') && <Link to="/bookings" style={linkStyle(pathname === '/bookings')} onClick={close}>Bookings</Link>}
                <Link to="/notifications" style={linkStyle(pathname === '/notifications')} onClick={close}>Notifications</Link>
                <Link to="/profile" style={linkStyle(pathname === '/profile')} onClick={close}>Profile</Link>
                <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--bd)', display: 'grid', gap: 8 }}>
                  <InstallAppButton />
                  <button type="button" className="btn ghost" style={{ justifyContent: 'center' }} onClick={() => { close(); logout(); }}>Log out</button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" style={linkStyle(pathname === '/login')} onClick={close}>Log in</Link>
                <Link to="/register" style={linkStyle(pathname === '/register')} onClick={close}>Sign up</Link>
                <Link to="/terms" style={linkStyle(pathname === '/terms')} onClick={close}>Terms</Link>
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
        <Route path="*" element={<p className="center">Page not found.</p>} />
      </Routes>
    </>
  );
}
