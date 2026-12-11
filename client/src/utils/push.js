import { api } from '../api.js';

export function decodeApplicationServerKey(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function isPushSupportedInBrowser() {
  if (typeof window === 'undefined') return false;
  const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isInstalled = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  return Boolean(
    window.isSecureContext
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window
    && (!isAppleMobile || isInstalled)
  );
}

export async function registerPushSubscription(publicKey) {
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeApplicationServerKey(publicKey),
    });
  }
  await api.post('/notifications/push/subscription', subscription.toJSON());
  return subscription;
}
