import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role, tv: user.tokenVersion ?? 0 }, config.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: config.JWT_EXPIRES_IN,
  });
}

function maxAgeMs() {
  const m = /^(\d+)([smhd])$/.exec(config.JWT_EXPIRES_IN);
  if (!m) return 7 * 86400000;
  return Number(m[1]) * { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
}

export function cookieOptions() {
  return { httpOnly: true, secure: config.COOKIE_SECURE, sameSite: config.COOKIE_SAMESITE, path: '/', maxAge: maxAgeMs() };
}

export function setAuthCookie(res, user) {
  res.cookie(config.COOKIE_NAME, signToken(user), cookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge: _maxAge, ...opts } = cookieOptions();
  res.clearCookie(config.COOKIE_NAME, opts);
}
