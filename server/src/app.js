import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './modules/auth/auth.routes.js';
import professionalRoutes from './modules/professionals/professionals.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import categoryRoutes from './modules/categories/category.routes.js';
import locationRoutes from './modules/locations/locations.routes.js';
import serviceRequestRoutes from './modules/serviceRequests/serviceRequests.routes.js';
import quotationRoutes from './modules/quotations/quotations.routes.js';
import bookingRoutes from './modules/bookings/bookings.routes.js';
import otpRoutes from './modules/otp/otp.routes.js';
import paymentRoutes from './modules/payments/payments.routes.js';
import payoutRoutes from './modules/payouts/payouts.routes.js';
import notificationRoutes from './modules/notifications/notifications.routes.js';
import videoRoutes from './modules/videoVerification/videoVerification.routes.js';
import reviewRoutes from './modules/reviews/reviews.routes.js';
import complaintRoutes from './modules/complaints/complaints.routes.js';
import analyticsRoutes from './modules/admin/analytics.routes.js';
import { webhook } from './modules/payments/payments.webhook.js';
import referralRoutes from './modules/referrals/referrals.routes.js';

const app = express();

// Render terminates HTTPS at its proxy. Trust only the nearest proxy for client IPs.
if (env.nodeEnv === 'production') app.set('trust proxy', 1);

export const allowedOrigins = new Set([
  env.clientUrl,
  ...(env.nodeEnv !== 'production' ? ['http://localhost:5173', 'http://localhost:5174'] : []),
]);

app.use(helmet());
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowedOrigins.has(origin)),
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Razorpay webhook needs the raw body for signature checking, so it is mounted before JSON parsers.
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '100kb' }), webhook);

// Allow larger JSON payloads only on photo/image upload prefixes; keep all other endpoints tight at 100kb.
const largeJson = express.json({ limit: '700kb' });
const standardJson = express.json({ limit: '100kb' });
app.use('/api/professionals', largeJson);
app.use('/api/service-requests', largeJson);
app.use('/api/categories', largeJson);
app.use(standardJson);

app.use(cookieParser());

// Defense-in-depth CSRF protection for cookie-authenticated mutations:
// requires both an allowed Origin (when cross-origin or browser-supplied) and our custom header.
app.use((req, res, next) => {
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  if (mutating && req.cookies?.token && !req.headers.authorization?.startsWith('Bearer ')) {
    const origin = req.get('origin');
    const csrfHeader = req.get('x-requested-with');
    if ((origin && !allowedOrigins.has(origin)) || csrfHeader !== 'ServiceBridge') {
      return res.status(403).json({ success: false, message: 'Request origin or CSRF header is not allowed' });
    }
  }
  next();
});

app.use(mongoSanitize());
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? 'ok' : 'degraded',
    db: dbReady ? 'connected' : 'disconnected',
    authMode: 'cookie',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/professionals', professionalRoutes);
app.use('/api/admin/analytics', analyticsRoutes); // before the generic admin router
app.use('/api/admin', adminRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/service-requests', serviceRequestRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/video-verification', videoRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/complaints', complaintRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
