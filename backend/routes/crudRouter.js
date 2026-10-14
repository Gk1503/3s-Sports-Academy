import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParams, objectId } from '../validators/common.js';
import { paginationSchema } from '../utils/pagination.js';
import { ROLES } from '../utils/roles.js';

/**
 * Builds a router for a CMS-style resource:
 *   GET    /public        published items (no auth)
 *   GET    /              paginated list   (readRoles)
 *   GET    /:id           single item      (readRoles)
 *   POST   /              create           (writeRoles)
 *   PATCH  /:id           update           (writeRoles)
 *   DELETE /:id           delete           (writeRoles)
 *   PUT    /reorder       set order        (writeRoles)
 */
export function crudRouter({ crud, createSchema, listQuery = z.object({}), publicQuery, readRoles = [ROLES.ADMIN], writeRoles = [ROLES.ADMIN], withPublic = true }) {
  const router = Router();
  if (withPublic) router.get('/public', validate({ query: publicQuery || z.object({}) }), crud.listPublic);
  router.use(authenticate);
  router.get('/', authorize(...readRoles), validate({ query: paginationSchema.extend(listQuery.shape) }), crud.list);
  router.put('/reorder', authorize(...writeRoles), validate({ body: z.object({ ids: z.array(objectId).min(1).max(500) }) }), crud.reorder);
  router.get('/:id', authorize(...readRoles), validate({ params: idParams }), crud.get);
  router.post('/', authorize(...writeRoles), validate({ body: createSchema }), crud.create);
  router.patch('/:id', authorize(...writeRoles), validate({ params: idParams, body: createSchema.partial() }), crud.update);
  router.delete('/:id', authorize(...writeRoles), validate({ params: idParams }), crud.remove);
  return router;
}
