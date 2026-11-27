import { IImageStorage } from '../../../domains/league/application/ports/IImageStorage.js';
import { DomainError } from '../../domain/DomainError.js';

const ALLOWED_MIMETYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 1.5 * 1024 * 1024; // 1.5 MB

export class InlineImageStorage extends IImageStorage {
  /**
   * @param {Buffer} buffer
   * @param {string} [_folder='league']
   * @param {string} [mimetype='image/jpeg']
   * @returns {Promise<{ url: string, publicId: null }>}
   */
  async upload(buffer, _folder = 'league', mimetype = 'image/jpeg') {
    if (!mimetype || !ALLOWED_MIMETYPES.includes(mimetype)) {
      throw new DomainError('Formato no permitido. Usa JPG, PNG o WebP', 400);
    }

    if (!buffer || buffer.length > MAX_SIZE_BYTES) {
      throw new DomainError('La imagen es demasiado grande (máx. 1.5 MB)', 413);
    }

    const base64 = buffer.toString('base64');
    return {
      url: `data:${mimetype};base64,${base64}`,
      publicId: null
    };
  }

  /**
   * @param {string|null} publicId
   * @returns {Promise<void>}
   */
  async delete(publicId) {
    if (!publicId) return;
    // No external storage to delete from in inline mode
  }
}
