import { v2 as cloudinary } from 'cloudinary';
import env from '../../../config/env.js';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET
});

export class CloudinaryService {
  /**
   * Sube un buffer de imagen a Cloudinary
   * @param {Buffer} buffer
   * @param {string} [folder='gallery']
   * @param {string} [publicId]
   * @returns {Promise<{ secure_url: string, public_id: string, url: string }>} URL y public_id de la imagen
   */
  async uploadBuffer(buffer, folder = 'gallery', publicId = null) {
    const finalPublicId = publicId || `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const uploadOptions = {
      public_id: finalPublicId,
      overwrite: false,
      transformation: [{ quality: 'auto', fetch_format: 'auto' }]
    };
    if (!finalPublicId.includes('/')) {
      uploadOptions.folder = folder;
    }

    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          reject(error);
        } else {
          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
            url: result.secure_url,
            toString() {
              return result.secure_url;
            }
          });
        }
      });
      stream.end(buffer);
    });
  }

  /**
   * Sube una imagen (buffer, Data URL o base64) a Cloudinary
   * @param {Buffer | string} image
   * @param {string} [folder='gallery']
   * @param {string} [publicId]
   * @returns {Promise<{ secure_url: string, public_id: string, url: string }>}
   */
  async upload(image, folder = 'gallery', publicId = null) {
    const finalPublicId = publicId || `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    if (Buffer.isBuffer(image)) {
      return this.uploadBuffer(image, folder, finalPublicId);
    }
    const uploadOptions = {
      public_id: finalPublicId,
      overwrite: false,
      transformation: [{ quality: 'auto', fetch_format: 'auto' }]
    };
    if (!finalPublicId.includes('/')) {
      uploadOptions.folder = folder;
    }

    const result = await cloudinary.uploader.upload(image, uploadOptions);
    return {
      secure_url: result.secure_url,
      public_id: result.public_id,
      url: result.secure_url,
      toString() {
        return result.secure_url;
      }
    };
  }

  /**
   * Elimina una imagen de Cloudinary por su publicId guardado
   * @param {string} publicId
   */
  async deleteByPublicId(publicId) {
    try {
      if (!publicId) return;
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      console.warn('Cloudinary delete failed:', err.message);
    }
  }

  /**
   * Elimina una imagen de Cloudinary por URL
   * @param {string} imageUrl
   */
  async deleteByUrl(imageUrl) {
    try {
      // Extraer el public_id de la URL
      const parts = imageUrl.split('/');
      const filename = parts[parts.length - 1].split('.')[0];
      const folder = parts[parts.length - 2];
      await cloudinary.uploader.destroy(`${folder}/${filename}`);
    } catch (err) {
      console.warn('Cloudinary delete failed:', err.message);
    }
  }
}

export const CloudinaryMediaStorage = CloudinaryService;
export default new CloudinaryService();
