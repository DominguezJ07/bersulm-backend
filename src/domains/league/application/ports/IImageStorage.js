/**
 * Port for image storage services (e.g., Cloudinary)
 */
export class IImageStorage {
  /**
   * @param {Buffer} _buffer
   * @param {string} [_folder]
   * @param {string} [_mimetype]
   * @returns {Promise<{ url: string, publicId: string|null }>}
   */
  async upload(_buffer, _folder = 'league', _mimetype = 'image/jpeg') {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _publicId
   * @returns {Promise<void>}
   */
  async delete(_publicId) {
    throw new Error('Method not implemented');
  }
}
