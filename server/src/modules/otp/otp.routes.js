import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { protect, authorize } from '../../middleware/auth.js';
import { validate, validateObjectId } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendSmsOtp, smsEnabled } from '../../utils/sms.js';
import { emailEnabled, sendEmailOtp } from '../../utils/email.js';
import { OTP_TTL_MS, OTP_COOLDOWN_MS, generateOtp, hashOtp, verifyAndConsumeOtp } from '../../utils/otpService.js';
import { notify } from '../notifications/notify.js';
import { OTPVerification } from './otp.model.js';
import { Booking } from '../bookings/booking.model.js';
import { Professional } from '../professionals/professional.model.js';

const KINDS = {
  arrival: { type: 'ARRIVAL', from: 'CONFIRMED', to: 'IN_PROGRESS' },
  completion: { type: 'COMPLETION', from: 'COMPLETION_PENDING', to: 'COMPLETED' },
};
const MAX_GENERATIONS = 3;

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'Too many OTP requests. Wait a minute.' },
});

const router = Router();
router.use(protect);

// Customer asks for an OTP to read out to the professional
router.post('/:id/:kind/generate', authorize('customer'), validateObjectId('id'), limiter, asyncHandler(async (req, res) => {
  const cfg = KINDS[req.params.kind];
  if (!cfg) throw new ApiError(404, 'Unknown OTP type');
  const b = await Booking.findOne({ _id: req.params.id, customerId: req.user._id });
  if (!b) throw new ApiError(404, 'Booking not found');
  if (b.status !== cfg.from) throw new ApiError(409, `This OTP is only available when the booking is ${cfg.from}`);
  if (env.nodeEnv === 'production' && !smsEnabled() && !emailEnabled() && !env.demoOtpEcho) {
    throw new ApiError(503, 'OTP delivery is not configured. Add MSG91 or SMTP credentials, or enable DEMO_OTP_ECHO.');
  }

  const prior = await OTPVerification.find({ bookingId: b._id, type: cfg.type }).sort({ createdAt: -1 });
  if (prior.length >= MAX_GENERATIONS) throw new ApiError(429, 'OTP limit reached for this booking. Please contact support.');
  if (prior[0] && Date.now() - prior[0].createdAt.getTime() < OTP_COOLDOWN_MS) {
    throw new ApiError(429, 'Please wait a minute before requesting a new OTP');
  }

  await OTPVerification.updateMany({ bookingId: b._id, type: cfg.type, usedAt: null, invalidatedAt: null }, { invalidatedAt: new Date() });
  const otp = generateOtp();
  await OTPVerification.create({
    bookingId: b._id,
    type: cfg.type,
    otpHash: hashOtp(`booking:${b._id}:${cfg.type}`, otp),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  const generationsLeft = MAX_GENERATIONS - prior.length - 1;
  if (smsEnabled()) {
    await sendSmsOtp({ phone: req.user.phone, otp });
    return res.status(201).json({ success: true, data: { expiresInMinutes: 5, delivery: 'sms', generationsLeft } });
  }
  if (emailEnabled()) {
    await sendEmailOtp({ to: req.user.email, name: req.user.name, otp });
    res.set('Cache-Control', 'no-store');
    if (env.demoOtpEcho || env.nodeEnv !== 'production') {
      return res.status(201).json({ success: true, data: { otp, expiresInMinutes: 5, delivery: 'email+echo', generationsLeft } });
    }
    return res.status(201).json({ success: true, data: { expiresInMinutes: 5, delivery: 'email', generationsLeft } });
  }

  res.set('Cache-Control', 'no-store');
  res.status(201).json({
    success: true,
    data: { otp, expiresInMinutes: 5, delivery: env.nodeEnv === 'production' ? 'demo-only' : 'mock-in-app', generationsLeft },
  });
}));

// Professional enters the OTP the customer reads out
router.post('/:id/:kind/verify', authorize('professional'), validateObjectId('id'), limiter, validate(z.object({ otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits') })), asyncHandler(async (req, res) => {
  const cfg = KINDS[req.params.kind];
  if (!cfg) throw new ApiError(404, 'Unknown OTP type');
  const pro = await Professional.findOne({ userId: req.user._id });
  const b = pro && (await Booking.findOne({ _id: req.params.id, professionalId: pro._id }));
  if (!b) throw new ApiError(404, 'Booking not found');
  if (b.status !== cfg.from) throw new ApiError(409, `Booking must be ${cfg.from} for this step`);

  await verifyAndConsumeOtp({
    Model: OTPVerification,
    query: { bookingId: b._id, type: cfg.type },
    scope: `booking:${b._id}:${cfg.type}`,
    candidateOtp: req.body.otp,
    missingMessage: 'No active OTP. Ask the customer to generate a new one.',
    expiredMessage: 'OTP expired. Ask the customer for a new one.',
    tooManyAttemptsMessage: 'Too many wrong attempts. Ask the customer for a new OTP.',
  });

  const update = { status: cfg.to, $push: { history: { status: cfg.to, by: req.user._id } } };
  if (cfg.to === 'COMPLETED') update.isActive = false;
  const booking = await Booking.findOneAndUpdate({ _id: b._id, status: cfg.from }, update, { new: true });
  if (!booking) throw new ApiError(409, 'Booking status changed. Refresh and try again.');

  await notify(booking.customerId, {
    type: 'booking',
    title: cfg.to === 'IN_PROGRESS' ? 'Work has started' : 'Job completed',
    body: cfg.to === 'IN_PROGRESS' ? 'Arrival confirmed with your OTP.' : 'You can now pay for the service.',
    link: '/bookings',
  });
  res.json({ success: true, data: { booking } });
}));

export default router;
