import { LeagueValidationError } from '../domain/LeagueErrors.js';

export class CreateLeagueProductUseCase {
  /**
   * @param {import('../domain/ILeagueProductRepository').ILeagueProductRepository} leagueProductRepository
   * @param {import('./ports/IImageStorage').IImageStorage} imageStorage
   */
  constructor(leagueProductRepository, imageStorage) {
    this.leagueProductRepository = leagueProductRepository;
    this.imageStorage = imageStorage;
  }

  /**
   * @param {Object} params
   * @param {string} params.name
   * @param {string} [params.description]
   * @param {number} params.price
   * @param {number} params.points
   * @param {Buffer} [params.buffer]
   * @param {Object|Buffer} [params.file]
   * @param {string} [params.mimetype='image/jpeg']
   * @param {boolean} [params.isActive=true]
   * @param {number} [params.order=0]
   * @returns {Promise<Object>}
   */
  async execute({
    name,
    description = '',
    price,
    points,
    buffer = null,
    file = null,
    mimetype = 'image/jpeg',
    isActive = true,
    order = 0
  }) {
    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      throw new LeagueValidationError('El nombre del producto debe tener entre 2 y 60 caracteres');
    }

    if (description && (typeof description !== 'string' || description.trim().length > 200)) {
      throw new LeagueValidationError('La descripción no puede superar los 200 caracteres');
    }

    const priceNum = parseInt(price, 10);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      throw new LeagueValidationError('El precio debe ser un número entero mayor o igual a 0');
    }

    const pointsNum = parseInt(points, 10);
    if (Number.isNaN(pointsNum) || pointsNum < 1 || pointsNum > 1000) {
      throw new LeagueValidationError('Los puntos deben ser un número entero entre 1 y 1000');
    }

    const orderNum = parseInt(order, 10) || 0;
    const activeBool = isActive === undefined || isActive === null ? true : Boolean(isActive);

    const imageBuffer = buffer || (Buffer.isBuffer(file) ? file : file?.buffer) || null;
    const effectiveMimeType = mimetype || file?.mimetype || 'image/jpeg';
    let image = { url: null, publicId: null };
    let imageUrl = undefined;
    let imagePublicId = undefined;

    if (imageBuffer) {
      const uploaded = await this.imageStorage.upload(imageBuffer, 'league', effectiveMimeType);
      image = {
        url: uploaded.url,
        publicId: uploaded.publicId || null
      };
      imageUrl = uploaded.url;
      imagePublicId = uploaded.publicId || null;
    }

    const productData = {
      name: name.trim(),
      description: description ? description.trim() : '',
      price: priceNum,
      points: pointsNum,
      image,
      isActive: activeBool,
      order: orderNum
    };

    if (imageUrl) {
      productData.imageUrl = imageUrl;
      productData.imagePublicId = imagePublicId;
    }

    return this.leagueProductRepository.create(productData);
  }
}
