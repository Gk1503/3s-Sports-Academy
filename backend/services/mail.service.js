import nodemailer from 'nodemailer';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

let transporter = null;
if (config.mailEnabled) {
  transporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT || 587,
    secure: config.SMTP_SECURE,
    auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
  });
}

/** Sends an email when SMTP is configured; otherwise does nothing. Never throws. */
export async function sendMail({ to, subject, text }) {
  if (!transporter || !to) return false;
  try {
    await transporter.sendMail({ from: config.MAIL_FROM, to, subject, text });
    return true;
  } catch (err) {
    logger.error('Email delivery failed', { subject, message: err.message });
    return false;
  }
}
