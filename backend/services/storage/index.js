import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { config } from '../../config/env.js';
import { createLocalDriver } from './localDriver.js';
import { logger } from '../../utils/logger.js';
import { ApiError } from '../../utils/ApiError.js';

/**
 * Storage abstraction. Add a new driver (e.g. S3, Cloudinary) exposing put(key, buffer) -> url
 * and remove(key), then select it with STORAGE_DRIVER.
 */
const drivers = {
  local: () => createLocalDriver({ rootDir: path.resolve(config.UPLOAD_DIR), publicBaseUrl: config.PUBLIC_UPLOAD_BASE_URL }),
};

const driver = drivers[config.STORAGE_DRIVER]();

/** Validate, resize and store an uploaded image as WebP with a thumbnail. */
export async function storeImage(file, folder = 'misc', { maxWidth = 1600, thumbWidth = 640 } = {}) {
  let image;
  try {
    image = sharp(file.buffer, { failOn: 'error' }).rotate();
    await image.metadata();
  } catch {
    throw ApiError.badRequest('Uploaded file is not a valid image');
  }
  const id = crypto.randomBytes(12).toString('hex');
  const key = `${folder}/${id}.webp`;
  const thumbKey = `${folder}/${id}-thumb.webp`;
  const full = await image.clone().resize({ width: maxWidth, height: maxWidth, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
  const thumb = await image.clone().resize({ width: thumbWidth, height: thumbWidth, fit: 'inside', withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
  const [url, thumbUrl] = await Promise.all([driver.put(key, full.data), driver.put(thumbKey, thumb)]);
  return { url, thumbUrl, key, provider: driver.name, width: full.info.width, height: full.info.height };
}

/** Remove a stored image. Static seed assets (provider "static") are never deleted. */
export async function removeImage(ref) {
  if (!ref?.key || ref.provider !== driver.name) return;
  try {
    await driver.remove(ref.key);
    await driver.remove(ref.key.replace(/\.webp$/, '-thumb.webp'));
  } catch (err) {
    logger.warn('Failed to remove stored image', { key: ref.key, message: err.message });
  }
}
