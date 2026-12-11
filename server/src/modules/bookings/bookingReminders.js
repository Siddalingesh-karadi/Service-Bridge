import { Booking } from './booking.model.js';
import { notify } from '../notifications/notify.js';
import { parseSlotKeyIst } from '../../utils/date.js';

const HOUR_MS = 60 * 60 * 1000;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Scans confirmed bookings and sends 24h and 2h upcoming-service reminders
 * to the assigned professional without duplicating alerts.
 */
export async function runBookingReminders(now = new Date()) {
  const bookings = await Booking.find({
    status: 'CONFIRMED',
    $or: [{ reminder24hSentAt: null }, { reminder2hSentAt: null }],
  })
    .populate('requestId', 'category address preferredDate preferredTime')
    .populate('professionalId', 'userId');

  let sentCount = 0;

  for (const b of bookings) {
    const slotDate = parseSlotKeyIst(b.slotKey);
    const proUserId = b.professionalId?.userId;
    if (!slotDate || !proUserId) continue;

    const diffMs = slotDate.getTime() - now.getTime();
    if (diffMs <= 0) continue;

    const category = b.requestId?.category || 'service';
    const date = b.requestId?.preferredDate || b.slotKey.slice(0, 10);
    const time = b.requestId?.preferredTime || b.slotKey.slice(11, 16);
    const address = b.requestId?.address ? ` · ${b.requestId.address}` : '';

    if (diffMs <= 2 * HOUR_MS && !b.reminder2hSentAt) {
      const claimed = await Booking.findOneAndUpdate(
        { _id: b._id, status: 'CONFIRMED', reminder2hSentAt: null },
        {
          $set: {
            reminder2hSentAt: now,
            ...(b.reminder24hSentAt ? {} : { reminder24hSentAt: now }),
          },
        }
      );
      if (claimed) {
        await notify(proUserId, {
          type: 'booking',
          title: 'Upcoming service in ~2 hours',
          body: `Reminder: ${category} booking today at ${time}${address}`,
          link: '/bookings',
        });
        sentCount += 1;
      }
    } else if (diffMs <= 24 * HOUR_MS && diffMs > 2 * HOUR_MS && !b.reminder24hSentAt) {
      const claimed = await Booking.findOneAndUpdate(
        { _id: b._id, status: 'CONFIRMED', reminder24hSentAt: null },
        { $set: { reminder24hSentAt: now } }
      );
      if (claimed) {
        await notify(proUserId, {
          type: 'booking',
          title: 'Upcoming service reminder',
          body: `Reminder: ${category} booking on ${date} at ${time}${address}`,
          link: '/bookings',
        });
        sentCount += 1;
      }
    }
  }

  return sentCount;
}

/**
 * Starts the periodic background reminder check on server boot.
 */
export function startBookingReminderScheduler() {
  const tick = () => {
    runBookingReminders().catch((err) => {
      console.error('Booking reminder check failed:', err.message);
    });
  };
  const initialTimer = setTimeout(tick, 10 * 1000);
  if (typeof initialTimer.unref === 'function') initialTimer.unref();

  const intervalTimer = setInterval(tick, CHECK_INTERVAL_MS);
  if (typeof intervalTimer.unref === 'function') intervalTimer.unref();

  return () => {
    clearTimeout(initialTimer);
    clearInterval(intervalTimer);
  };
}
