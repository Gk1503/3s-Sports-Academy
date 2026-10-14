import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

function readToken(req) {
  const cookie = req.cookies?.[config.COOKIE_NAME];
  if (cookie) return cookie;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

async function resolveUser(req) {
  const token = readToken(req);
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
  const user = await User.findById(payload.sub).lean();
  // Deactivated users and revoked tokens (tokenVersion bump on logout-all / password change) are rejected.
  if (!user || !user.isActive || user.tokenVersion !== payload.tv) return null;
  return { id: String(user._id), _id: user._id, name: user.name, role: user.role, email: user.email, username: user.username };
}

export async function authenticate(req, _res, next) {
  const user = await resolveUser(req);
  if (!user) return next(ApiError.unauthorized('Your session has expired. Please sign in again.'));
  req.user = user;
  next();
}

export async function optionalAuth(req, _res, next) {
  req.user = await resolveUser(req);
  next();
}

export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
