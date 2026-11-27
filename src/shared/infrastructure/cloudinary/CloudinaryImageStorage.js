import { IImageStorage } from '../../../domains/league/application/ports/IImageStorage.js';
import cloudinaryService from './CloudinaryService.js';
import { DomainError } from '../../domain/DomainError.js';

export class CloudinaryImageStorage extends IImageStorage {
  /**
   * @param {import('./CloudinaryService').CloudinaryService} [service]
   */
  constructor(service = cloudinaryService) {
    super();
    this.service = service;
  }

  /**
   * @param {Buffer} buffer
   * @param {string} [folder='league']
   * @param {string} [_mimetype='image/jpeg']
   * @returns {Promise<{ url: string, publicId: string }>}
   */
  async upload(buffer, folder = 'league', _mimetype = 'image/jpeg') {
    try {
      const publicId = `league/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await this.service.uploadBuffer(buffer, folder, publicId);
      if (!res?.secure_url) {
        throw new Error('Cloudinary no devolvió URL');
      }
      return { url: res.secure_url, publicId: res.public_id };
    } catch (err) {
      if (err instanceof DomainError) throw err;
      console.error('League product image upload failed:', err);
      throw new DomainError('No se pudo subir la imagen', 502);
    }
  }

  /**
   * @param {string} publicId
   * @returns {Promise<void>}
   */
  async delete(publicId) {
    if (!publicId) return;
    try {
      await this.service.deleteByPublicId(publicId);
    } catch (err) {
      console.warn('Error deleting image from Cloudinary:', err.message);
    }
  }
}
