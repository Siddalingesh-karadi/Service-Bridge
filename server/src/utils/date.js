const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns today's date string (YYYY-MM-DD) in IST (+05:30).
 */
export function getIstDateString(now = new Date()) {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

/**
 * Parses a date ("YYYY-MM-DD") and time ("HH:MM") as an IST Date object.
 */
export function parseIstSlot(dateStr, timeStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr || '')) {
    return null;
  }
  const d = new Date(`${dateStr}T${timeStr}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Parses a booking slotKey ("YYYY-MM-DDTHH:MM") in IST (+05:30).
 */
export function parseSlotKeyIst(slotKey) {
  if (!slotKey || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(slotKey)) return null;
  const d = new Date(`${slotKey}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Checks whether the given IST date and time are not in the past.
 * Allows a 2-minute grace window for network/form submission latency.
 */
export function isFutureOrCurrentIstSlot(dateStr, timeStr, now = new Date()) {
  const slot = parseIstSlot(dateStr, timeStr);
  if (!slot) return false;
  return slot.getTime() >= now.getTime() - 2 * 60 * 1000;
}
