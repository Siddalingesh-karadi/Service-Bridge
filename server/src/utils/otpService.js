import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;

export function generateOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

export function hashOtp(scope, otp) {
  return crypto.createHmac('sha256', env.otpHmacSecret).update(`${scope}:${otp}`).digest('hex');
}

export function safeEqualHex(a, b) {
  return a.length === b.length && crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

/**
 * Shared atomic OTP verification helper:
 * - ensures an active non-expired record exists
 * - atomically increments attempts before comparing digests (prevents parallel brute-force)
 * - atomically consumes the OTP on match (prevents replay)
 */
export async function verifyAndConsumeOtp({
  Model,
  query,
  scope,
  candidateOtp,
  missingMessage = 'No active OTP. Request a new code.',
  expiredMessage = 'OTP expired. Request a new code.',
  tooManyAttemptsMessage = 'Too many wrong attempts. Request a new OTP.',
}) {
  const rec = await Model.findOne({ ...query, usedAt: null, invalidatedAt: null }).sort({ createdAt: -1 });
  if (!rec) throw new ApiError(400, missingMessage);
  if (rec.expiresAt.getTime() < Date.now()) throw new ApiError(400, expiredMessage);

  const tracked = await Model.findOneAndUpdate(
    { _id: rec._id, usedAt: null, invalidatedAt: null, attempts: { $lt: rec.maxAttempts } },
    { $inc: { attempts: 1 } },
    { new: true }
  );
  if (!tracked) throw new ApiError(429, tooManyAttemptsMessage);

  if (!safeEqualHex(hashOtp(scope, candidateOtp), tracked.otpHash)) {
    throw new ApiError(400, `Incorrect OTP. ${tracked.maxAttempts - tracked.attempts} attempt(s) left.`);
  }

  const consumed = await Model.findOneAndUpdate(
    { _id: tracked._id, usedAt: null },
    { usedAt: new Date() }
  );
  if (!consumed) throw new ApiError(409, 'This OTP was already used');
  return consumed;
}
