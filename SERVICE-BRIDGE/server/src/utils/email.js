import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export function emailEnabled() {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

let transporter = null;
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: { user: env.smtpUser, pass: env.smtpPass },
    });
  }
  return transporter;
}

export async function sendEmailOtp({ to, name, otp }) {
  if (!emailEnabled()) {
    throw new ApiError(503, 'Email OTP delivery is not configured on the server.');
  }
  try {
    await getTransporter().sendMail({
      from: env.smtpFrom,
      to,
      subject: 'Your ServiceBridge Login OTP',
      text: `Hi ${name || 'there'},\n\nYour ServiceBridge login OTP is: ${otp}\n\nThis code expires in 5 minutes. Do not share it with anyone.`,
      html: `<p>Hi ${name || 'there'},</p><p>Your ServiceBridge login OTP is: <strong style="font-size:20px;letter-spacing:2px;">${otp}</strong></p><p>This code expires in 5 minutes. Do not share it with anyone.</p>`,
    });
  } catch (err) {
    throw new ApiError(502, `Email delivery failed: ${err.message}`);
  }
}
