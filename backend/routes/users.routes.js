import { Router } from 'express';
import * as c from '../controllers/users.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { paginationSchema } from '../utils/pagination.js';
import { createUserSchema, updateUserSchema, userListQuery } from '../validators/auth.validators.js';

const router = Router();
router.use(authenticate, authorize('admin'));
router.get('/', validate({ query: paginationSchema.extend(userListQuery.shape) }), c.listUsers);
router.post('/', validate({ body: createUserSchema }), c.createUser);
router.patch('/:id', validate({ params: idParams, body: updateUserSchema }), c.updateUser);
router.post('/:id/reset-password', validate({ params: idParams }), c.resetPassword);
export default router;
