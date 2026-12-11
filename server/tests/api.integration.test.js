import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/servicebridge_test';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = TEST_MONGO_URI;
process.env.JWT_SECRET = 'integration-test-jwt-secret-over-32-bytes';
process.env.AADHAAR_FINGERPRINT_SECRET = 'integration-test-aadhaar-secret-over-32';
process.env.OTP_HMAC_SECRET = 'integration-test-otp-hmac-secret-over-32';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';

const { connectDB } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');
const { User } = await import('../src/modules/users/user.model.js');
const { AuthOtp } = await import('../src/modules/auth/authOtp.model.js');
const { ServiceCategory } = await import('../src/modules/categories/category.model.js');
const { Professional } = await import('../src/modules/professionals/professional.model.js');
const { Payment } = await import('../src/modules/payments/payment.model.js');
const { Payout } = await import('../src/modules/payouts/payout.model.js');
const { Referral } = await import('../src/modules/referrals/referral.model.js');
const { markPaid } = await import('../src/modules/payments/payments.service.js');
const { getIstDateString } = await import('../src/utils/date.js');

let server;
let baseUrl;
let dbAvailable = false;

try {
  await connectDB();
  dbAvailable = true;
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
} catch (err) {
  console.warn(`Skipping DB integration tests: MongoDB unavailable (${err.message})`);
}

function extractCookie(res) {
  const raw = res.headers.get('set-cookie') || '';
  const match = raw.match(/token=([^;]+)/);
  return match ? `token=${match[1]}` : '';
}

async function req(path, { method = 'GET', body, cookie, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
      'X-Requested-With': 'ServiceBridge',
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, cookie: extractCookie(res) };
}

test.after(async () => {
  if (dbAvailable) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Integration suite', { skip: !dbAvailable }, async (t) => {
  await mongoose.connection.dropDatabase();
  await ServiceCategory.create({ name: 'Plumbing', slug: 'plumbing', commissionPercent: 15 });

  let adminCookie = '';
  let customerCookie = '';
  let proCookie = '';
  let proId = '';
  let requestId = '';
  let quoteId = '';
  let bookingId = '';

  await t.test('Health check reports connected database', async () => {
    const res = await req('/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.db, 'connected');
  });

  await t.test('Registration sets httpOnly cookie without leaking raw JWT in JSON', async () => {
    const referrerRes = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Referrer User',
        email: 'referrer@test.local',
        phone: '9876543210',
        password: 'Password1',
        role: 'customer',
        city: 'Shivamogga',
        acceptedTerms: true,
      },
    });
    assert.equal(referrerRes.status, 201);
    assert.equal(referrerRes.json.data.token, undefined);
    assert.ok(referrerRes.cookie.startsWith('token='));

    const refData = await req('/referrals/mine', { cookie: referrerRes.cookie });
    assert.equal(refData.status, 200);
    const refCode = refData.json.data.referralCode;

    const custRes = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Customer One',
        email: 'customer@test.local',
        phone: '9876543211',
        password: 'Password1',
        role: 'customer',
        city: 'Shivamogga',
        referralCode: refCode,
        acceptedTerms: true,
      },
    });
    assert.equal(custRes.status, 201);
    customerCookie = custRes.cookie;
  });

  await t.test('Login prevents account enumeration and logout revokes JWT', async () => {
    const unknown = await req('/auth/login', {
      method: 'POST',
      body: { email: 'nobody@test.local', password: 'Password1' },
    });
    const wrongPw = await req('/auth/login', {
      method: 'POST',
      body: { email: 'customer@test.local', password: 'WrongPassword1' },
    });
    assert.equal(unknown.status, 401);
    assert.equal(wrongPw.status, 401);
    assert.equal(unknown.json.message, wrongPw.json.message);

    // CSRF protection rejects cookie-backed mutation missing custom header
    const noCsrf = await req('/service-requests', {
      method: 'POST',
      cookie: customerCookie,
      headers: { 'X-Requested-With': '' },
      body: {},
    });
    assert.equal(noCsrf.status, 403);

    // Logout revokes tokenVersion on User
    const logoutCheck = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Temp User',
        email: 'temp@test.local',
        phone: '9876543219',
        password: 'Password1',
        role: 'customer',
        city: 'Shivamogga',
        acceptedTerms: true,
      },
    });
    const tempCookie = logoutCheck.cookie;
    const beforeLogout = await req('/auth/me', { cookie: tempCookie });
    assert.equal(beforeLogout.status, 200);

    await req('/auth/logout', { method: 'POST', cookie: tempCookie });
    const afterLogout = await req('/auth/me', { cookie: tempCookie });
    assert.equal(afterLogout.status, 401);
  });

  await t.test('Admin accounts cannot use passwordless phone OTP login', async () => {
    const adminUser = await User.create({
      name: 'Admin Tester',
      email: 'admin@test.local',
      phone: '9876543200',
      password: 'AdminPassword123',
      role: 'admin',
      city: 'Shivamogga',
    });

    const otpReq = await req('/auth/login/otp/request', {
      method: 'POST',
      body: { phone: adminUser.phone },
    });
    assert.equal(otpReq.status, 200);
    assert.equal(otpReq.json.data.devOtp, undefined);
    assert.equal(await AuthOtp.countDocuments({ target: adminUser.phone }), 0);

    // Normal admin email + password + OTP login works
    const loginRes = await req('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.local', password: 'AdminPassword123' },
    });
    assert.equal(loginRes.status, 200);
    const emailOtp = loginRes.json.data.devOtp;
    const verifyRes = await req('/auth/login/email-otp/verify', {
      method: 'POST',
      body: { email: 'admin@test.local', otp: emailOtp },
    });
    assert.equal(verifyRes.status, 200);
    adminCookie = verifyRes.cookie;
  });

  await t.test('Category slug validation & contextual 409 error', async () => {
    const badSlug = await req('/categories', {
      method: 'POST',
      cookie: adminCookie,
      body: { name: '---' },
    });
    assert.equal(badSlug.status, 400);

    const dupCat = await req('/categories', {
      method: 'POST',
      cookie: adminCookie,
      body: { name: 'Plumbing' },
    });
    assert.equal(dupCat.status, 409);
    assert.ok(!dupCat.json.message.includes('email or phone'));
  });

  await t.test('Admin adds approved professional, customer creates request, booking cancel reopens request', async () => {
    const addPro = await req('/admin/professionals', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        name: 'Plumber Pro',
        email: 'pro@test.local',
        phone: '9876543212',
        city: 'Shivamogga',
        tempPassword: 'Password1',
        categories: ['plumbing'],
        skills: ['Pipe repair'],
        experienceYears: 5,
        lat: 13.93,
        lng: 75.57,
      },
    });
    assert.equal(addPro.status, 201);
    proId = addPro.json.data.profile._id;

    // Pro signs in via phone OTP
    const proOtpReq = await req('/auth/login/otp/request', {
      method: 'POST',
      body: { phone: '9876543212' },
    });
    const proVerify = await req('/auth/login/otp/verify', {
      method: 'POST',
      body: { phone: '9876543212', otp: proOtpReq.json.data.devOtp },
    });
    assert.equal(proVerify.status, 200);
    proCookie = proVerify.cookie;

    // Customer creates service request
    const srRes = await req('/service-requests', {
      method: 'POST',
      cookie: customerCookie,
      body: {
        category: 'plumbing',
        description: 'Kitchen sink pipe is leaking badly',
        address: '123 Secret Customer Street, Shivamogga',
        lat: 13.9299,
        lng: 75.5681,
        preferredDate: getIstDateString(new Date(Date.now() + 24 * 3600 * 1000)),
        preferredTime: '11:00',
        urgency: 'normal',
      },
    });
    assert.equal(srRes.status, 201);
    requestId = srRes.json.data.item._id;

    // Eligible view withholds customer address
    const eligible = await req('/service-requests/eligible', { cookie: proCookie });
    assert.equal(eligible.status, 200);
    assert.equal(eligible.json.data.items.length, 1);
    assert.equal(eligible.json.data.items[0].address, undefined);

    // Pro sends quotation
    const quoteRes = await req('/quotations', {
      method: 'POST',
      cookie: proCookie,
      body: { requestId, price: 500, etaMinutes: 30, message: 'Can fix quickly' },
    });
    assert.equal(quoteRes.status, 201);
    quoteId = quoteRes.json.data.item._id;

    // Customer accepts quotation
    const bookRes = await req('/bookings', {
      method: 'POST',
      cookie: customerCookie,
      body: { quotationId: quoteId },
    });
    assert.equal(bookRes.status, 201);
    bookingId = bookRes.json.data.booking._id;

    // Customer cancels booking -> ServiceRequest reopens to 'open'
    const cancelRes = await req(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      cookie: customerCookie,
      body: { reason: 'Need different slot' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.data.booking.status, 'CANCELLED');

    const srDetail = await req(`/service-requests/${requestId}`, { cookie: customerCookie });
    assert.equal(srDetail.status, 200);
    assert.equal(srDetail.json.data.item.status, 'open');

    // Cancelled booking redacts customer address for professional
    const proBookings = await req('/bookings/mine', { cookie: proCookie });
    const cancelledBooking = proBookings.json.data.items.find((b) => b._id === bookingId);
    assert.equal(cancelledBooking.requestId.address, undefined);
  });

  await t.test('Full booking OTP lifecycle, extra parts, payment, payout, and webhook idempotency', async () => {
    // New request & quote for completion flow
    const sr2 = await req('/service-requests', {
      method: 'POST',
      cookie: customerCookie,
      body: {
        category: 'plumbing',
        description: 'Bathroom mixer tap replacement needed',
        address: '456 Main Road, Shivamogga',
        lat: 13.9299,
        lng: 75.5681,
        preferredDate: getIstDateString(new Date(Date.now() + 24 * 3600 * 1000)),
        preferredTime: '14:00',
        urgency: 'normal',
      },
    });
    const sr2Id = sr2.json.data.item._id;
    const q2 = await req('/quotations', {
      method: 'POST',
      cookie: proCookie,
      body: { requestId: sr2Id, price: 600 },
    });
    const b2 = await req('/bookings', {
      method: 'POST',
      cookie: customerCookie,
      body: { quotationId: q2.json.data.item._id },
    });
    const b2Id = b2.json.data.booking._id;

    // Arrival OTP
    const arrGen = await req(`/otp/${b2Id}/arrival/generate`, { method: 'POST', cookie: customerCookie });
    assert.equal(arrGen.status, 201);
    const arrVerify = await req(`/otp/${b2Id}/arrival/verify`, {
      method: 'POST',
      cookie: proCookie,
      body: { otp: arrGen.json.data.otp },
    });
    assert.equal(arrVerify.status, 200);
    assert.equal(arrVerify.json.data.booking.status, 'IN_PROGRESS');

    // Extra part request & approval
    const partRes = await req(`/bookings/${b2Id}/extra-parts`, {
      method: 'POST',
      cookie: proCookie,
      body: { title: 'Brass valve', price: 200 },
    });
    assert.equal(partRes.status, 201);
    const partId = partRes.json.data.booking.extraParts[0]._id;

    const approvePart = await req(`/bookings/${b2Id}/extra-parts/${partId}/decision`, {
      method: 'POST',
      cookie: customerCookie,
      body: { decision: 'approve' },
    });
    assert.equal(approvePart.status, 200);
    assert.equal(approvePart.json.data.booking.amountPaise, 80000);

    // Mark work finished & verify completion OTP
    const readyRes = await req(`/bookings/${b2Id}/ready`, { method: 'POST', cookie: proCookie });
    assert.equal(readyRes.status, 200);
    const compGen = await req(`/otp/${b2Id}/completion/generate`, { method: 'POST', cookie: customerCookie });
    const compVerify = await req(`/otp/${b2Id}/completion/verify`, {
      method: 'POST',
      cookie: proCookie,
      body: { otp: compGen.json.data.otp },
    });
    assert.equal(compVerify.status, 200);
    assert.equal(compVerify.json.data.booking.status, 'COMPLETED');

    // Payment + webhook signature + markPaid transaction & idempotency
    const proDoc = await Professional.findById(proId);
    const custDoc = await User.findOne({ email: 'customer@test.local' });
    const pay = await Payment.create({
      bookingId: b2Id,
      customerId: custDoc._id,
      professionalId: proDoc._id,
      amountPaise: 80000,
      commissionPercentSnapshot: 15,
      commissionPaise: 12000,
      professionalSharePaise: 68000,
      razorpayOrderId: 'order_test_12345',
    });

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_test_12345', order_id: 'order_test_12345', amount: 80000, currency: 'INR' } } },
    });
    const sig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(payload).digest('hex');

    const whRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': sig,
        'x-razorpay-event-id': 'evt_unique_1',
      },
      body: payload,
    });
    assert.equal(whRes.status, 200);
    assert.equal((await whRes.json()).received, true);

    // Duplicate webhook event returns duplicate: true
    const whDup = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': sig,
        'x-razorpay-event-id': 'evt_unique_1',
      },
      body: payload,
    });
    assert.equal((await whDup.json()).duplicate, true);

    // Re-running markPaid is idempotent
    const replay = await markPaid({ orderId: pay.razorpayOrderId, paymentId: 'pay_test_12345' });
    assert.equal(replay.alreadyProcessed, true);

    const payout = await Payout.findOne({ paymentId: pay._id });
    assert.ok(payout);
    assert.equal(payout.amountPaise, 68000);

    const referral = await Referral.findOne({ referredUserId: custDoc._id });
    assert.equal(referral.status, 'REWARDED');
  });
});
