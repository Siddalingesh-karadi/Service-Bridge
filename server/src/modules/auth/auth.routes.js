import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../users/user.model.js';
import { AuthOtp } from './authOtp.model.js';
import { env } from '../../config/env.js';
import { withTransaction, sessionOpt } from '../../config/db.js';
import { protect } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { INDIAN_MOBILE_RE, sendSmsOtp, smsEnabled } from '../../utils/sms.js';
import { emailEnabled, sendEmailOtp } from '../../utils/email.js';
import { OTP_TTL_MS, OTP_COOLDOWN_MS, generateOtp, hashOtp, verifyAndConsumeOtp } from '../../utils/otpService.js';
import { createReferralCode } from '../referrals/referralCode.js';
import { Referral } from '../referrals/referral.model.js';

const router = Router();
// Precomputed valid bcrypt hash used to equalize response timing when an email does not exist.
const DUMMY_PASSWORD_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEe.W0fQ4dH1x7i9jS7Z6zQ9m1zQ8p2uK6a';

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().regex(INDIAN_MOBILE_RE, 'Enter a valid 10-digit mobile number starting with 6-9'),
  password: z.string().min(8).max(72).regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number').refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes'),
  role: z.enum(['customer', 'professional']),
  city: z.string().trim().min(2).max(60),
  referralCode: z.string().trim().max(16).optional().or(z.literal('')),
  acceptedTerms: z.boolean().refine((accepted) => accepted, 'You must agree to the Terms & Conditions'),
});
const loginSchema = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(256) });
const phoneOtpRequestSchema = z.object({
  phone: z.string().trim().regex(INDIAN_MOBILE_RE, 'Enter a valid 10-digit mobile number starting with 6-9'),
});
const phoneOtpVerifySchema = z.object({
  phone: z.string().trim().regex(INDIAN_MOBILE_RE, 'Enter a valid 10-digit mobile number starting with 6-9'),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});
const emailOtpVerifySchema = z.object({
  email: z.string().trim().email().max(254),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

const createAuthLimiter = (limit = 15) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many sign-in attempts. Wait 15 minutes and try again.' },
});
const registerLimiter = createAuthLimiter(15);
const loginLimiter = createAuthLimiter(15);
const otpLimiter = createAuthLimiter(15);

const isProd = env.nodeEnv === 'production';
const cookieOptions = { httpOnly: true, sameSite: isProd ? 'none' : 'lax', secure: isProd, path: '/', maxAge: 7 * 24 * 60 * 60 * 1000 };
const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, city: user.city, status: user.status });

function setSession(res, user) {
  const token = jwt.sign({ id: user._id, tv: user.tokenVersion ?? 0 }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
  res.cookie('token', token, cookieOptions);
}

router.post('/register', registerLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  if (await User.exists({ $or: [{ email }, { phone: req.body.phone }] })) {
    throw new ApiError(409, 'An account with this email or phone already exists');
  }
  const { referralCode: enteredCode, ...registration } = req.body;
  delete registration.acceptedTerms;
  const code = enteredCode?.trim().toUpperCase();
  let referrer = null;
  if (code) {
    if (req.body.role !== 'customer') throw new ApiError(400, 'Referral codes are for customer accounts');
    referrer = await User.findOne({ referralCode: code, role: 'customer', status: 'active' }).select('_id');
    if (!referrer) throw new ApiError(400, 'Referral code not found. Check the code and try again.');
  }

  const user = await withTransaction(async (session) => {
    const opts = sessionOpt(session);
    const [created] = await User.create([{
      ...registration,
      email,
      termsAcceptedAt: new Date(),
      termsVersion: 'demo-v1',
      ...(req.body.role === 'customer' ? { referralCode: createReferralCode() } : {}),
    }], opts);
    if (referrer) {
      await Referral.create([{ referrerUserId: referrer._id, referredUserId: created._id }], opts);
    }
    return created;
  });

  setSession(res, user);
  res.status(201).json({ success: true, data: { user: publicUser(user) } });
}));

router.post('/login', loginLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email }).select('+password');
  const passwordValid = user
    ? await user.comparePassword(req.body.password)
    : await bcrypt.compare(req.body.password, DUMMY_PASSWORD_HASH).then(() => false);
  if (!user || !passwordValid) throw new ApiError(401, 'Invalid email or password');
  if (user.status !== 'active') throw new ApiError(403, 'This account is unavailable. Contact an administrator.');
  if (env.nodeEnv === 'production' && !emailEnabled() && !env.demoOtpEcho) {
    throw new ApiError(503, 'Email OTP delivery is not configured. Add SMTP credentials before enabling email OTP login.');
  }

  const latest = await AuthOtp.findOne({ target: email, channel: 'email', purpose: 'login' }).sort({ createdAt: -1 });
  if (latest && Date.now() - latest.createdAt.getTime() < OTP_COOLDOWN_MS) {
    throw new ApiError(429, 'Please wait a minute before requesting another email OTP');
  }

  await AuthOtp.updateMany({ target: email, channel: 'email', purpose: 'login', usedAt: null, invalidatedAt: null }, { invalidatedAt: new Date() });
  const otp = generateOtp();
  await AuthOtp.create({
    target: email,
    channel: 'email',
    purpose: 'login',
    otpHash: hashOtp(`auth:email:${email}`, otp),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  if (emailEnabled()) {
    await sendEmailOtp({ to: email, name: user.name, otp });
    return res.json({ success: true, data: { requiresOtp: true, delivery: 'email', expiresInMinutes: 5 } });
  }
  console.log(`[DEV EMAIL OTP] login ${email}: ${otp}`);
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { requiresOtp: true, delivery: env.nodeEnv === 'production' ? 'demo-only' : 'dev-console', devOtp: otp, expiresInMinutes: 5 } });
}));

router.post('/login/email-otp/verify', otpLimiter, validate(emailOtpVerifySchema), asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase();
  await verifyAndConsumeOtp({
    Model: AuthOtp,
    query: { target: email, channel: 'email', purpose: 'login' },
    scope: `auth:email:${email}`,
    candidateOtp: req.body.otp,
    missingMessage: 'No active email OTP. Log in again to request a new code.',
    expiredMessage: 'Email OTP expired. Request a new code.',
  });

  const user = await User.findOne({ email });
  if (!user || user.status !== 'active') throw new ApiError(403, 'This account is unavailable. Contact an administrator.');
  setSession(res, user);
  res.json({ success: true, data: { user: publicUser(user) } });
}));

router.post('/login/otp/request', otpLimiter, validate(phoneOtpRequestSchema), asyncHandler(async (req, res) => {
  const { phone } = req.body;
  if (env.nodeEnv === 'production' && !smsEnabled() && !emailEnabled() && !env.demoOtpEcho) {
    throw new ApiError(503, 'OTP delivery is not configured. Add MSG91 or SMTP credentials, or enable DEMO_OTP_ECHO.');
  }

  const user = await User.findOne({ phone });
  // Prevent account enumeration and block passwordless phone-OTP login for admin accounts.
  if (!user || user.status !== 'active' || user.role === 'admin') {
    return res.json({ success: true, data: { delivery: 'if-registered', expiresInMinutes: 5 } });
  }

  const latest = await AuthOtp.findOne({ target: phone, channel: 'sms', purpose: 'login' }).sort({ createdAt: -1 });
  if (latest && Date.now() - latest.createdAt.getTime() < OTP_COOLDOWN_MS) {
    throw new ApiError(429, 'Please wait a minute before requesting another OTP');
  }

  await AuthOtp.updateMany({ target: phone, channel: 'sms', purpose: 'login', usedAt: null, invalidatedAt: null }, { invalidatedAt: new Date() });
  const otp = generateOtp();
  await AuthOtp.create({
    target: phone,
    channel: 'sms',
    purpose: 'login',
    otpHash: hashOtp(`auth:sms:${phone}`, otp),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  if (smsEnabled()) {
    await sendSmsOtp({ phone, otp });
    return res.json({ success: true, data: { delivery: 'sms', expiresInMinutes: 5 } });
  }
  if (emailEnabled()) {
    await sendEmailOtp({ to: user.email, name: user.name, otp });
    res.set('Cache-Control', 'no-store');
    if (env.demoOtpEcho || env.nodeEnv !== 'production') {
      return res.json({ success: true, data: { delivery: 'email+echo', devOtp: otp, expiresInMinutes: 5 } });
    }
    return res.json({ success: true, data: { delivery: 'email', expiresInMinutes: 5 } });
  }
  console.log(`[DEV SMS OTP] login ${phone}: ${otp}`);
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { delivery: env.nodeEnv === 'production' ? 'demo-only' : 'dev-console', devOtp: otp, expiresInMinutes: 5 } });
}));

router.post('/login/otp/verify', otpLimiter, validate(phoneOtpVerifySchema), asyncHandler(async (req, res) => {
  const { phone, otp } = req.body;
  await verifyAndConsumeOtp({
    Model: AuthOtp,
    query: { target: phone, channel: 'sms', purpose: 'login' },
    scope: `auth:sms:${phone}`,
    candidateOtp: otp,
  });

  const user = await User.findOne({ phone });
  if (!user || user.status !== 'active' || user.role === 'admin') {
    throw new ApiError(403, 'This account is unavailable. Contact an administrator.');
  }
  setSession(res, user);
  res.json({ success: true, data: { user: publicUser(user) } });
}));

router.get('/me', protect, (req, res) => res.json({ success: true, data: { user: publicUser(req.user) } }));

router.post('/logout', asyncHandler(async (req, res) => {
  const bearer = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  const token = req.cookies?.token || bearer;
  if (token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      if (payload?.id) {
        await User.updateOne({ _id: payload.id }, { $inc: { tokenVersion: 1 } });
      }
    } catch {
      // Expired or invalid token still clears the cookie cleanly.
    }
  }
  res.clearCookie('token', { httpOnly: true, sameSite: isProd ? 'none' : 'lax', secure: isProd, path: '/' });
  res.json({ success: true, data: { user: null } });
}));

export default router;
