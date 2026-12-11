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

  const load = () => api.get('/video-verification/mine')
    .then((r) => setS(r.data.data.session))
    .catch((e) => setMsg(errorText(e)));

  useEffect(() => {
    load();
    const tmr = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 15000);
    socket.on('notification', load);
    return () => {
      clearInterval(tmr);
      socket.off('notification', load);
    };
  }, []);

  async function request() {
    setMsg('');
    try { await api.post('/video-verification/request'); await load(); }
    catch (e) { setMsg(errorText(e)); }
  }

  async function cancelSession() {
    if (!s?._id) return;
    setMsg('');
    try {
      await api.post(`/video-verification/${s._id}/cancel`);
      setJoined(false);
      await load();
    } catch (e) { setMsg(errorText(e)); }
  }

  if (s === undefined) return null;
  return (
    <>
      <h2>{t('liveVideoVerification')}</h2>
      <div className="card">
        {(!s || (s.status === 'COMPLETED' && s.result === 'FAILED')) && (
          <button type="button" className="btn" onClick={request}>{t('requestVideoVerification')}</button>
        )}
        {s?.status === 'REQUESTED' && (
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ margin: 0 }}>{t('videoRequestedNote')}</p>
            <button type="button" className="btn ghost" onClick={cancelSession}>Cancel request</button>
          </div>
        )}
        {s?.status === 'LIVE' && !joined && (
          <div className="row">
            <button type="button" className="btn" onClick={() => setJoined(true)}>{t('joinVideoCall')}</button>
            <button type="button" className="btn ghost" onClick={cancelSession}>Cancel session</button>
          </div>
        )}
        {s?.status === 'LIVE' && joined && <VideoRoom sessionId={s._id} />}
        {s?.status === 'COMPLETED' && <p>{t('lastResult')}: <strong>{s.result}</strong>{s.notes && ` (${s.notes})`}</p>}
        {msg && <p className="error" role="alert">{msg}</p>}
        <small>{t('videoConsentNote')}</small>
      </div>
    </>
  );
}
