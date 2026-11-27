import pino from 'pino';
import { CloudinaryImageStorage } from '../cloudinary/CloudinaryImageStorage.js';
import { InlineImageStorage } from './InlineImageStorage.js';

const logger = pino({ name: 'league-storage' });
let logged = false;

/**
 * Reset logging state (for testing purposes).
 */
export function _resetLoggedState() {
  logged = false;
}

/**
 * Creates image storage strategy based on environment variables.
 * @param {Object} [env=process.env]
 * @returns {import('../../../domains/league/application/ports/IImageStorage').IImageStorage}
 */
export function createImageStorage(env = process.env) {
  const imageStorageType = (env?.IMAGE_STORAGE || 'inline').toLowerCase();
  const hasCloudinary = Boolean(env?.CLOUDINARY_CLOUD_NAME && env?.CLOUDINARY_API_KEY && env?.CLOUDINARY_API_SECRET);

  if (imageStorageType === 'cloudinary') {
    if (hasCloudinary) {
      if (!logged) {
        logger.info('Imágenes de la Liga: Cloudinary');
        logged = true;
      }
      return new CloudinaryImageStorage();
    }
    logger.warn('IMAGE_STORAGE=cloudinary pero faltan credenciales; usando MongoDB (base64)');
    if (!logged) {
      logger.info('Imágenes de la Liga: MongoDB (base64)');
      logged = true;
    }
    return new InlineImageStorage();
  }

  if (!logged) {
    logger.info('Imágenes de la Liga: MongoDB (base64)');
    logged = true;
  }
  return new InlineImageStorage();
}
