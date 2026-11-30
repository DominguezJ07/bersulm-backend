import { LeagueValidationError } from '../domain/LeagueErrors.js';
import { NotFoundError } from '../../../shared/domain/DomainError.js';

export class UpdateLeagueProductUseCase {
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
   * @param {boolean} isActive
   * @returns {Promise<Object>}
   */
  async setActive(id, isActive) {
    const product = await this.leagueProductRepository.update(id, { isActive });
    if (!product) throw new NotFoundError('Producto no encontrado');
    return product;
  }

  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} [params.name]
   * @param {string} [params.description]
   * @param {number} [params.price]
   * @param {number} [params.points]
   * @param {Buffer} [params.buffer]
   * @param {Object|Buffer} [params.file]
   * @param {string} [params.mimetype='image/jpeg']
   * @param {boolean|string} [params.removeImage]
   * @param {boolean} [params.isActive]
   * @param {number} [params.order]
   * @returns {Promise<Object>}
   */
  async execute({
    id,
    name,
    description,
    price,
    points,
    buffer = null,
    file = null,
    mimetype = 'image/jpeg',
    removeImage = false,
    isActive,
    order
  }) {
    const product = await this.leagueProductRepository.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }

    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
        throw new LeagueValidationError('El nombre del producto debe tener entre 2 y 60 caracteres');
      }
      updateData.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || description.trim().length > 200) {
        throw new LeagueValidationError('La descripción no puede superar los 200 caracteres');
      }
      updateData.description = description.trim();
    }

    if (price !== undefined) {
      const priceNum = parseInt(price, 10);
      if (Number.isNaN(priceNum) || priceNum < 0) {
        throw new LeagueValidationError('El precio debe ser un número entero mayor o igual a 0');
      }
      updateData.price = priceNum;
    }

    if (points !== undefined) {
      const pointsNum = parseInt(points, 10);
      if (Number.isNaN(pointsNum) || pointsNum < 1 || pointsNum > 1000) {
        throw new LeagueValidationError('Los puntos deben ser un número entero entre 1 y 1000');
      }
      updateData.points = pointsNum;
    }

    if (order !== undefined) {
      updateData.order = parseInt(order, 10) || 0;
    }

    if (isActive !== undefined) {
      updateData.isActive = Boolean(isActive);
    }

    const shouldRemove = removeImage === true || removeImage === 'true';
    const imageBuffer = buffer || (Buffer.isBuffer(file) ? file : file?.buffer) || null;
    const effectiveMimeType = mimetype || file?.mimetype || 'image/jpeg';

    if (shouldRemove) {
      const prevPublicId = product.imagePublicId || product.image?.publicId;
      if (prevPublicId) {
        await this.imageStorage.delete(prevPublicId);
      }
      updateData.image = { url: null, publicId: null };
      updateData.imageUrl = null;
      updateData.imagePublicId = null;
    } else if (imageBuffer) {
      const prevPublicId = product.imagePublicId || product.image?.publicId;
      if (prevPublicId) {
        await this.imageStorage.delete(prevPublicId);
      }
      const uploaded = await this.imageStorage.upload(imageBuffer, 'league', effectiveMimeType);
      updateData.image = {
        url: uploaded.url,
        publicId: uploaded.publicId || null
      };
      updateData.imageUrl = uploaded.url;
      updateData.imagePublicId = uploaded.publicId || null;
    }

    const updated = await this.leagueProductRepository.update(id, updateData);
    if (!updated) throw new NotFoundError('Producto no encontrado');
    return updated;
  }
}
