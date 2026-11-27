import { GalleryItemNotFound, UnauthorizedGalleryAction } from '../domain/GalleryErrors.js';
import CloudinaryService from '../../../shared/infrastructure/cloudinary/CloudinaryService.js';

export class DeleteGalleryItemUseCase {
  /**
   * @param {import('../domain/IGalleryRepository').IGalleryRepository} galleryRepository
   * @param {import('../../../shared/infrastructure/cloudinary/CloudinaryService').CloudinaryService} [cloudinaryService]
   */
  constructor(galleryRepository, cloudinaryService = CloudinaryService) {
    this.galleryRepository = galleryRepository;
    this.cloudinaryService = cloudinaryService;
  }

  /**
   * @param {Object} user
   * @param {'client' | 'admin'} user.role
   * @param {string} id
   * @returns {Promise<import('../domain/GalleryItem.entity').GalleryItem>}
   */
  async execute(user, id) {
    if (!user || user.role !== 'admin') {
      throw new UnauthorizedGalleryAction();
    }

    const galleryItem = await this.galleryRepository.findById(id);
    if (!galleryItem) {
      throw new GalleryItemNotFound();
    }

    if (galleryItem.publicId) {
      await this.cloudinaryService.deleteByPublicId(galleryItem.publicId);
    }

    await this.galleryRepository.delete(id);
    return galleryItem;
  }
}
