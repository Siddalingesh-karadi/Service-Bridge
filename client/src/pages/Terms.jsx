import { Link } from 'react-router-dom';
import { useLang } from '../i18n/LanguageContext.jsx';
import '../phase2.css';

export default function Terms() {
  const { t } = useLang();
  return (
    <main className="wrap">
      <Link to="/register">{t('backToSignup')}</Link>
      <h1>{t('termsTitle')}</h1>
      <p className="card">{t('termsIntro')}</p>

      <section className="card">
        <h2>{t('termsS1T')}</h2>
        <p>{t('termsS1D')}</p>
      </section>

      <section className="card">
        <h2>{t('termsS2T')}</h2>
        <ul>
          <li>{t('termsS2L1')}</li>
          <li>{t('termsS2L2')}</li>
          <li>{t('termsS2L3')}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{t('termsS3T')}</h2>
        <ul>
          <li>{t('termsS3L1')}</li>
          <li>{t('termsS3L2')}</li>
          <li>{t('termsS3L3')}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{t('termsS4T')}</h2>
        <ul>
          <li>{t('termsS4L1')}</li>
          <li>{t('termsS4L2')}</li>
          <li>{t('termsS4L3')}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{t('termsS5T')}</h2>
        <ul>
          <li>{t('termsS5L1')}</li>
          <li>{t('termsS5L2')}</li>
          <li>{t('termsS5L3')}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{t('termsS6T')}</h2>
        <p>{t('termsS6D')}</p>
      </section>
    </main>
  );
}
