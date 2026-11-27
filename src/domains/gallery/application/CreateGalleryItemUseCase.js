import { GalleryItem } from '../domain/GalleryItem.entity.js';
import { UnauthorizedGalleryAction } from '../domain/GalleryErrors.js';
import CloudinaryService from '../../../shared/infrastructure/cloudinary/CloudinaryService.js';

export class CreateGalleryItemUseCase {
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
   * @param {string} user._id
   * @param {'client' | 'admin'} user.role
   * @param {Object} galleryData
   * @param {string} galleryData.imageUrl
   * @param {string} [galleryData.publicId]
   * @param {string} galleryData.title
   * @param {'todos' | 'cortes' | 'barba'} galleryData.category
   * @param {boolean} [galleryData.isActive]
   * @param {number} [galleryData.order]
   * @returns {Promise<import('../domain/GalleryItem.entity').GalleryItem>}
   */
  async execute(user, galleryData) {
    if (!user || user.role !== 'admin') {
      throw new UnauthorizedGalleryAction();
    }

    let imageUrl = galleryData.imageUrl;
    let publicId = galleryData.publicId || null;

    if (!publicId && typeof imageUrl === 'string' && imageUrl.startsWith('data:')) {
      try {
        const uniquePublicId = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const uploadRes = await this.cloudinaryService.upload(imageUrl, 'gallery', uniquePublicId);
        imageUrl = uploadRes.secure_url;
        publicId = uploadRes.public_id;
      } catch (err) {
        console.warn('Cloudinary upload in CreateGalleryItemUseCase failed, saving image directly:', err.message);
      }
    }

    const galleryItem = GalleryItem.create({
      imageUrl,
      publicId,
      title: galleryData.title,
      category: galleryData.category,
      isActive: galleryData.isActive,
      order: galleryData.order,
      uploadedBy: user._id || user.id
    });

    return await this.galleryRepository.save(galleryItem);
  }
}
