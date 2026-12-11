import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import { CITIES } from '../cities.js';
import { compressImage } from '../utils/compressImage.js';
import { getIstTodayString } from '../utils/format.js';

export default function NewRequest() {
  const nav = useNavigate();
  const { t } = useLang();
  const [params] = useSearchParams();
  const initCat = params.get('category') || '';
  const initService = params.get('service') || '';
  const initPrice = params.get('price') || '';
  const initDesc = initService
    ? `${initService}${initPrice ? ` (Catalog price: ₹${initPrice})` : ''}`
    : '';
  const today = getIstTodayString();
  const [cats, setCats] = useState([]);
  const [city, setCity] = useState('Shivamogga');
  const [gps, setGps] = useState(null);
  const [f, setF] = useState({
    category: initCat,
    description: initDesc,
    address: '',
    preferredDate: today,
    preferredTime: '10:00',
    urgency: 'normal',
    instructions: '',
    photoData: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    api.get('/categories')
      .then((r) => setCats(r.data.data.items))
      .catch((err) => setError(errorText(err)));
  }, []);

  const onPhotoPick = async (file) => {
    if (!file) return;
    setError('');
    try {
      const photoData = await compressImage(file);
      setF((prev) => ({ ...prev, photoData }));
    } catch (err) {
      setError(err.message);
    }
  };

  const useGps = () => {
    if (!navigator.geolocation) {
      setError('Your browser does not support location access.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ lat: p.coords.latitude, lng: p.coords.longitude }); setError(''); },
      () => setError('Location permission denied. Using the city centre instead.')
    );
  };

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const pos = gps || CITIES[city];
    try {
      await api.post('/service-requests', { ...f, ...pos });
      nav('/customer/requests');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap narrow">
      <h1>{t('newRequest')}</h1>
      <form className="card" onSubmit={submit}>
        <label>{t('servicesHeading')}
          <select value={f.category} onChange={set('category')} required>
            <option value="">Choose…</option>
            {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label>{t('describeProblem')}<input value={f.description} onChange={set('description')} required minLength={10} /></label>
        <label>{t('address')}<input value={f.address} onChange={set('address')} required minLength={5} /></label>
        <label>{t('city')}
          <select value={city} onChange={(e) => { setCity(e.target.value); setGps(null); }}>
            {Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button type="button" className="btn ghost" onClick={useGps}>
          {gps ? `✓ GPS location set (${gps.lat.toFixed(3)}, ${gps.lng.toFixed(3)})` : t('useMyLocation')}
        </button>
        <label>{t('preferredDate')}<input type="date" min={today} value={f.preferredDate} onChange={set('preferredDate')} required /></label>
        <label>{t('preferredTime')}<input type="time" value={f.preferredTime} onChange={set('preferredTime')} required /></label>
        <label>{t('urgency')}
          <select value={f.urgency} onChange={set('urgency')}>
            <option value="normal">Normal</option>
            <option value="urgent">Urgent</option>
            <option value="emergency">Emergency</option>
          </select>
        </label>
        <label>{t('extraInstructions')}<input value={f.instructions} onChange={set('instructions')} /></label>
        <label>{t('photoOfIssue')}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onPhotoPick(e.target.files?.[0])} />
        </label>
        {f.photoData && (
          <div className="row" style={{ gap: 10, alignItems: 'center' }}>
            <img src={f.photoData} alt="Issue preview" style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--bd)' }} />
            <button type="button" className="btn ghost" onClick={() => setF({ ...f, photoData: '' })}>Remove photo</button>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? '…' : t('postRequest')}</button>
        <small>Your address is shared only with the professional you book.</small>
      </form>
    </main>
  );
}
