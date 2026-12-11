import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/servicebridge_unit_test';
process.env.JWT_SECRET ||= 'unit-test-jwt-secret-at-least-32-bytes-long';
process.env.CLIENT_URL ||= 'http://localhost:5173';
process.env.AADHAAR_FINGERPRINT_SECRET ||= 'unit-test-aadhaar-secret-at-least-32-bytes';

const { isAadhaarChecksumValid, fingerprintAadhaar } = await import('../src/modules/professionals/aadhaar.js');
const { haversineKm } = await import('../src/utils/geo.js');
const { getIstDateString, parseIstSlot, isFutureOrCurrentIstSlot } = await import('../src/utils/date.js');
const { escapeHtml } = await import('../src/utils/email.js');
const { generateOtp, hashOtp, safeEqualHex } = await import('../src/utils/otpService.js');
const { splitAmount } = await import('../src/modules/payments/payments.service.js');

test('Aadhaar Verhoeff checksum validates known valid/invalid numbers', () => {
  // 200000000001 -> check Verhoeff valid example generated programmatically: 23412341234 + Verhoeff digit
  assert.equal(isAadhaarChecksumValid('123456789012'), false);
  assert.equal(isAadhaarChecksumValid('012345678901'), false); // starts with 0
  assert.equal(isAadhaarChecksumValid('112345678901'), false); // starts with 1
  assert.equal(isAadhaarChecksumValid('999999990019'), true);  // valid Verhoeff test number
  assert.equal(fingerprintAadhaar('999999990019'), fingerprintAadhaar('999999990019'));
  assert.notEqual(fingerprintAadhaar('999999990019'), '999999990019');
});

test('haversineKm computes distance accurately', () => {
  assert.equal(haversineKm([75.5681, 13.9299], [75.5681, 13.9299]), 0);
  const km = haversineKm([75.5681, 13.9299], [77.5946, 12.9716]); // Shivamogga -> Bengaluru
  assert.ok(km > 230 && km < 260, `Expected ~245 km, got ${km}`);
});

test('IST date helpers handle UTC midnight boundary properly', () => {
  // 2026-06-15T19:00:00Z is 2026-06-16 00:30 IST
  const utcEvening = new Date('2026-06-15T19:00:00.000Z');
  assert.equal(getIstDateString(utcEvening), '2026-06-16');
  const slot = parseIstSlot('2026-06-16', '01:00');
  assert.ok(slot instanceof Date);
  assert.equal(isFutureOrCurrentIstSlot('2026-06-16', '01:00', utcEvening), true);
  assert.equal(isFutureOrCurrentIstSlot('2026-06-15', '23:00', utcEvening), false);
});

test('escapeHtml neutralizes HTML injection payloads', () => {
  const escaped = escapeHtml('<script>alert("xss")</script> & \'test\'');
  assert.equal(escaped, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;');
});

test('OTP generation and HMAC verification utilities', () => {
  const otp = generateOtp();
  assert.match(otp, /^\d{6}$/);
  const h1 = hashOtp('auth:sms:9876543210', '123456');
  const h2 = hashOtp('auth:sms:9876543210', '123456');
  const h3 = hashOtp('auth:sms:9876543210', '654321');
  assert.equal(safeEqualHex(h1, h2), true);
  assert.equal(safeEqualHex(h1, h3), false);
});

test('splitAmount preserves total paise with integer rounding', () => {
  const { commissionPaise, professionalSharePaise } = splitAmount(59900, 15);
  assert.equal(commissionPaise + professionalSharePaise, 59900);
  assert.equal(commissionPaise, 8985);
  assert.equal(professionalSharePaise, 50915);
});
