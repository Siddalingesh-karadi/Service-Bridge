import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errorText } from '../api.js';
import Brand from '../Brand.jsx';

export default function Login() {
  const { login, requestLoginOtp, verifyLoginOtp } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('email'); // 'email' | 'phone'
  const [form, setForm] = useState({ email: '', password: '' });
  const [phoneForm, setPhoneForm] = useState({ phone: '', otp: '' });
  const [otpSent, setOtpSent] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submitEmail(e) {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try { const u = await login(form); nav(`/${u.role}`); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }

  async function sendOtp(e) {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      const data = await requestLoginOtp(phoneForm.phone);
      setOtpSent(true);
      setInfo(data.delivery === 'sms' ? 'OTP sent via SMS to your mobile number.' : `Dev mode OTP: ${data.devOtp}`);
    } catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }

  async function submitOtp(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try { const u = await verifyLoginOtp(phoneForm); nav(`/${u.role}`); }
    catch (err) { setError(errorText(err)); }
    finally { setBusy(false); }
  }

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setInfo('');
  };

  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <Brand light />
        <span className="auth-chip">Local help, connected</span>
        <h1>Welcome back.</h1>
        <p>Pick up where you left off with trusted local services, clear quotations, and secure bookings.</p>
        <div className="auth-points"><span>✓ Compare local professionals</span><span>✓ Confirm visits with OTP</span></div>
        <span className="auth-decoration auth-decoration-one" aria-hidden="true" />
        <span className="auth-decoration auth-decoration-two" aria-hidden="true" />
      </section>
      <form className="card auth-form" onSubmit={mode === 'email' ? submitEmail : (otpSent ? submitOtp : sendOtp)}>
        <div className="auth-heading">
          <span className="eyebrow">Your ServiceBridge account</span>
          <h2>Log in</h2>
          <p>{mode === 'email' ? 'Enter your email and password to continue.' : 'Sign in with your registered mobile number and SMS OTP.'}</p>
        </div>
        <div className="row" style={{ gap: 8, marginBottom: 4 }}>
          <button type="button" className={mode === 'email' ? 'btn' : 'btn outline'} onClick={() => switchMode('email')}>Email &amp; Password</button>
          <button type="button" className={mode === 'phone' ? 'btn' : 'btn outline'} onClick={() => switchMode('phone')}>Phone + SMS OTP</button>
        </div>
        {mode === 'email' ? (
          <>
            <label>Email<input type="email" value={form.email} onChange={set('email')} autoComplete="username" required /></label>
            <label>Password<input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required /></label>
          </>
        ) : (
          <>
            <label>Mobile number
              <input
                inputMode="numeric"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                placeholder="10-digit mobile starting with 6-9"
                value={phoneForm.phone}
                onChange={(e) => { setPhoneForm({ ...phoneForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }); setOtpSent(false); }}
                autoComplete="tel"
                required
              />
            </label>
            {otpSent && (
              <label>6-digit SMS OTP
                <input
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={phoneForm.otp}
                  onChange={(e) => setPhoneForm({ ...phoneForm, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  autoComplete="one-time-code"
                  required
                />
              </label>
            )}
          </>
        )}
        {info && <p className="ok" role="status">{info}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn auth-submit" disabled={busy}>
          {busy ? 'Please wait…' : (mode === 'email' ? 'Log in' : (otpSent ? 'Verify & Log in' : 'Send SMS OTP'))}
        </button>
        <p className="auth-switch">New to ServiceBridge? <Link to="/register">Create an account</Link></p>
      </form>
    </main>
  );
}
