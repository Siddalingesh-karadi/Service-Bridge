import { useEffect, useState } from 'react';
import { api, errorText } from '../api.js';
import { socket } from '../socket.js';
import { useLang } from '../i18n/LanguageContext.jsx';
import VideoRoom from './VideoRoom.jsx';

export default function VideoVerificationCard() {
  const { t } = useLang();
  const [s, setS] = useState(undefined);
  const [msg, setMsg] = useState('');
  const [joined, setJoined] = useState(false);
  const load = () => api.get('/video-verification/mine').then((r) => setS(r.data.data.session)).catch((e) => setMsg(errorText(e)));
  useEffect(() => {
    load();
    const tmr = setInterval(load, 8000);
    socket.on('notification', load);
    return () => { clearInterval(tmr); socket.off('notification', load); };
  }, []);

  async function request() {
    setMsg('');
    try { await api.post('/video-verification/request'); await load(); } catch (e) { setMsg(errorText(e)); }
  }
  if (s === undefined) return null;
  return (
    <>
      <h2>{t('liveVideoVerification')}</h2>
      <div className="card">
        {(!s || (s.status === 'COMPLETED' && s.result === 'FAILED')) && <button className="btn" onClick={request}>{t('requestVideoVerification')}</button>}
        {s?.status === 'REQUESTED' && <p>{t('videoRequestedNote')}</p>}
        {s?.status === 'LIVE' && !joined && <button className="btn" onClick={() => setJoined(true)}>{t('joinVideoCall')}</button>}
        {s?.status === 'LIVE' && joined && <VideoRoom sessionId={s._id} />}
        {s?.status === 'COMPLETED' && <p>{t('lastResult')}: <strong>{s.result}</strong>{s.notes && ` (${s.notes})`}</p>}
        {msg && <p className="error" role="alert">{msg}</p>}
        <small>{t('videoConsentNote')}</small>
      </div>
    </>
  );
}
