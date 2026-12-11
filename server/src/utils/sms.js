import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;

export function smsEnabled() {
  return Boolean(env.msg91AuthKey && env.msg91TemplateId);
}

/**
 * Send a 6-digit OTP via MSG91 OTP v5 API.
 * Expects a 10-digit local mobile number; prefixes env.msg91CountryCode (default 91).
 */
export async function sendSmsOtp({ phone, otp }) {
  if (!smsEnabled()) {
    throw new ApiError(503, 'SMS delivery is not configured on the server.');
  }

  const mobile = `${env.msg91CountryCode}${phone}`;
  let res;
  try {
    res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authkey: env.msg91AuthKey,
      },
      body: JSON.stringify({
        template_id: env.msg91TemplateId,
        mobile,
        otp,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    throw new ApiError(502, `SMS gateway request failed: ${err.message}`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.type === 'error') {
    throw new ApiError(502, `SMS delivery failed: ${data.message || res.statusText}`);
  }
  return data;
}
