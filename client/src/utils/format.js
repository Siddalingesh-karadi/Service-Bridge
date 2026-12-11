const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function formatInr(paise = 0, { decimals = 2 } = {}) {
  return `₹${(Number(paise || 0) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function getIstTodayString(now = new Date()) {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function isMobileViewport() {
  if (typeof window === 'undefined') return false;
  const mobileUa = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(window.navigator.userAgent);
  const coarseAndNarrow = Boolean(window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth <= 768);
  return mobileUa || coarseAndNarrow;
}
