import { NotFoundError } from '../../../shared/domain/DomainError.js';

export class DeleteLeagueProductUseCase {
  /**
   * @param {import('../domain/ILeagueProductRepository').ILeagueProductRepository} leagueProductRepository
   * @param {import('./ports/IImageStorage').IImageStorage} imageStorage
   */
  constructor(leagueProductRepository, imageStorage) {
    this.leagueProductRepository = leagueProductRepository;
    this.imageStorage = imageStorage;
  }

  /**
   * @param {string} id
   * @returns {Promise<{ deactivated: boolean, deleted?: boolean }>}
   */
  async execute(id) {
    const product = await this.leagueProductRepository.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }

    const hasMovements = await this.leagueProductRepository.hasMovements(id);
    if (hasMovements) {
      await this.leagueProductRepository.update(id, { isActive: false });
      return { deactivated: true };
    }

    if (product.image?.publicId) {
      await this.imageStorage.delete(product.image.publicId);
    }

    await this.leagueProductRepository.delete(id);
    return { deactivated: false, deleted: true };
  }
}
