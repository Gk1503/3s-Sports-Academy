import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import { loginSchema, changePasswordSchema } from '../validators/auth.validators.js';

const router = Router();
router.post('/login', loginLimiter, validate({ body: loginSchema }), c.login);
router.post('/logout', c.logout);
router.get('/session', optionalAuth, c.session);
router.get('/me', authenticate, c.me);
router.post('/logout-all', authenticate, c.logoutAll);
router.post('/change-password', authenticate, loginLimiter, validate({ body: changePasswordSchema }), c.changePassword);
export default router;
