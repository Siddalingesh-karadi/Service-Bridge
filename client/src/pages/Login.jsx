import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';
import { errorText } from '../api.js';
import Brand from '../Brand.jsx';

export default function Login() {
  const { login, verifyEmailOtp, requestLoginOtp, verifyLoginOtp } = useAuth();
  const { t } = useLang();
  const nav = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const trimmed = identifier.trim();
  const isPhoneInput = /^\d+$/.test(trimmed);
  const isValidPhone = /^[6-9]\d{9}$/.test(trimmed);
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);

  function onIdentifierChange(e) {
    setIdentifier(e.target.value);
    setOtpSent(false);
    setOtp('');
    setInfo('');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (isPhoneInput) {
      if (!isValidPhone) {
        setError('Enter a valid 10-digit mobile number starting with 6-9.');
        return;
      }
      setBusy(true);
      try {
        if (!otpSent) {
          const data = await requestLoginOtp(trimmed);
          setOtpSent(true);
          if (data.delivery === 'sms') setInfo('OTP sent via SMS to your mobile number.');
          else if (data.delivery === 'email') setInfo('OTP sent to your registered email address.');
          else if (data.delivery === 'email+echo') setInfo(`OTP sent to your registered email (In-app OTP: ${data.devOtp})`);
          else if (data.delivery === 'if-registered') setInfo('If an eligible account exists for this number, a 6-digit OTP has been sent.');
          else setInfo(`Dev/Demo OTP: ${data.devOtp}`);
        } else {
          const u = await verifyLoginOtp({ phone: trimmed, otp });
          nav(`/${u.role}`);
        }
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!isValidEmail) {
      setError('Enter a valid email address or 10-digit mobile number.');
      return;
    }

    setBusy(true);
    try {
      if (!otpSent) {
        const data = await login({ email: trimmed, password });
        setOtpSent(true);
        setInfo(data.delivery === 'email' ? 'OTP sent to your email address.' : `Dev mode Email OTP: ${data.devOtp}`);
      } else {
        const u = await verifyEmailOtp({ email: trimmed, otp });
        nav(`/${u.role}`);
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <Brand light />
        <span className="auth-chip">Local help, connected</span>
        <h1>{t('welcomeBack')}</h1>
        <p>{t('heroSubCustomer')}</p>
        <div className="auth-points"><span>✓ {t('cStep2T')}</span><span>✓ {t('cStep3T')}</span></div>
        <span className="auth-decoration auth-decoration-one" aria-hidden="true" />
        <span className="auth-decoration auth-decoration-two" aria-hidden="true" />
      </section>
      <form className="card auth-form" onSubmit={handleSubmit}>
        <div className="auth-heading">
          <span className="eyebrow">ServiceBridge</span>
          <h2>{t('login')}</h2>
          <p>{t('loginSub')}</p>
        </div>
        <label>{t('emailOrMobile')}
          <input
            type="text"
            value={identifier}
            onChange={onIdentifierChange}
            placeholder="you@example.com or 10-digit mobile"
            autoComplete="username"
            required
          />
        </label>
        {!isPhoneInput && !otpSent && (
          <label>{t('password')}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
        )}
        {otpSent && (
          <label>{isPhoneInput ? '6-digit SMS OTP' : '6-digit Email OTP'}
            <input
              inputMode="numeric"
              maxLength={6}
              pattern="[0-9]{6}"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              autoComplete="one-time-code"
              required
            />
          </label>
        )}
        {info && <p className="ok" role="status">{info}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn auth-submit" disabled={busy}>
          {busy ? '…' : (otpSent ? t('verifyLogin') : (isPhoneInput ? t('sendSmsOtp') : t('continueBtn')))}
        </button>
        <p className="auth-switch">{t('newToSb')} <Link to="/register">{t('createAccount')}</Link></p>
      </form>
    </main>
  );
}
