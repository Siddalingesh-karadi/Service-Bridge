import { useState } from 'react';
import { api, errorText } from '../api.js';
import { CITIES } from '../cities.js';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function ProfessionalLocation({ profile, onChange }) {
  const { t } = useLang();
  const [msg, setMsg] = useState({ type: '', text: '' });

  const save = async (fn, ok) => {
    setMsg({ type: '', text: '' });
    try {
      await fn();
      await onChange();
      setMsg({ type: 'ok', text: ok });
    } catch (e) {
      setMsg({ type: 'error', text: errorText(e) });
    }
  };

  const putLoc = (lat, lng) => api.put('/professionals/location', { lat, lng });

  const gps = () => {
    if (!navigator.geolocation) {
      setMsg({ type: 'error', text: 'Your browser has no location support. Use your city centre instead.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => save(() => putLoc(pos.coords.latitude, pos.coords.longitude), t('locationSaved')),
      () => setMsg({ type: 'error', text: 'Permission denied. Use your city centre instead.' })
    );
  };

  return (
    <>
      <h2>{t('locationAvailability')}</h2>
      <div className="card">
        <p>{profile.location ? t('locSavedNote') : t('noLocSavedNote')}</p>
        <div className="row">
          <button type="button" className="btn ghost" onClick={gps}>{t('useCurrentLoc')}</button>
          {Object.entries(CITIES).map(([n, c]) => (
            <button key={n} type="button" className="btn ghost" onClick={() => save(() => putLoc(c.lat, c.lng), t('locationSaved'))}>
              {n} {t('centre')}
            </button>
          ))}
        </div>
        <label>{t('availability')}
          <select value={profile.availability} onChange={(e) => save(() => api.put('/professionals/availability', { availability: e.target.value }), t('availabilityUpdated'))}>
            <option value="available">{t('availAvailable')}</option>
            <option value="busy">{t('availBusy')}</option>
            <option value="offline">{t('availOffline')}</option>
          </select>
        </label>
        {msg.text && <p className={msg.type === 'error' ? 'error' : 'ok'} role="status">{msg.text}</p>}
        <small>{t('offlineVisibilityNote')}</small>
      </div>
    </>
  );
}
