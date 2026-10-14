import { AuditLog } from '../models/index.js';
import { logger } from '../utils/logger.js';

export async function audit(req, { action, entity, entityId, summary, changes }) {
  try {
    await AuditLog.create({ actor: req.user?._id, action, entity, entityId, summary, changes, ip: req.ip });
  } catch (err) {
    // Auditing must never break the primary operation, but failures should be visible.
    logger.error('Failed to write audit log', { action, entity, message: err.message });
  }
}
