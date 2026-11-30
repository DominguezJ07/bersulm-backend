import { createHash } from 'node:crypto';
import { NotFoundError } from '../../../shared/domain/DomainError.js';

const INLINE_IMAGE = /^data:(image\/(?:jpeg|png|webp));base64,/;

export class GetLeagueProductImageUseCase {
  /**
   * @param {import('../domain/ILeagueProductRepository.js').ILeagueProductRepository} leagueProductRepository
   */
  constructor(leagueProductRepository) {
    this.leagueProductRepository = leagueProductRepository;
  }

  /**
   * @param {string} id
   * @returns {Promise<{ buffer: Buffer, contentType: string, etag: string } | { location: string }>}
   */
  async execute(id) {
    const image = await this.leagueProductRepository.findImageById(id);
    const source = image?.imageUrl || image?.image?.url;
    if (typeof source === 'string' && source.startsWith('https://res.cloudinary.com/')) {
      return { location: source };
    }

    const prefix = typeof source === 'string' ? INLINE_IMAGE.exec(source) : null;
    if (!prefix) throw new NotFoundError('Imagen del producto no encontrada');

    const contentType = prefix[1];
    const buffer = Buffer.from(source.slice(prefix[0].length), 'base64');
    if (buffer.length === 0) throw new NotFoundError('Imagen del producto no encontrada');

    const hash = createHash('sha256').update(contentType).update(buffer).digest('hex').slice(0, 24);
    return { buffer, contentType, etag: `"${hash}"` };
  }
}
