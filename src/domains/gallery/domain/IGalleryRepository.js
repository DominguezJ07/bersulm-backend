/**
 * @interface IGalleryRepository
 */
export class IGalleryRepository {
  /**
   * @returns {Promise<import('./GalleryItem.entity').GalleryItem[]>}
   */
  async findAll() {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _category
   * @returns {Promise<import('./GalleryItem.entity').GalleryItem[]>}
   */
  async findByCategory(_category) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<import('./GalleryItem.entity').GalleryItem | null>}
   */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./GalleryItem.entity').GalleryItem} _galleryItem
   * @returns {Promise<import('./GalleryItem.entity').GalleryItem>}
   */
  async save(_galleryItem) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./GalleryItem.entity').GalleryItem} _galleryItem
   * @returns {Promise<import('./GalleryItem.entity').GalleryItem>}
   */
  async update(_galleryItem) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<void>}
   */
  async delete(_id) {
    throw new Error('Not implemented');
  }
}
