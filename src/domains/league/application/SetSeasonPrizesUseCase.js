import { LeagueValidationError } from '../domain/LeagueErrors.js';
import { ConflictError } from '../../../shared/domain/DomainError.js';

export class SetSeasonPrizesUseCase {
  /**
   * @param {import('../domain/ILeagueSeasonRepository').ILeagueSeasonRepository} leagueSeasonRepository
   */
  constructor(leagueSeasonRepository) {
    this.leagueSeasonRepository = leagueSeasonRepository;
  }

  /**
   * @param {Object} params
   * @param {string} params.season
   * @param {Array<{ position: number, title: string, description?: string }>} params.prizes
   * @returns {Promise<Object>}
   */
  async execute({ season, prizes }) {
    if (!season || !/^\d{4}-(0[1-9]|1[0-2])$/.test(season)) {
      throw new LeagueValidationError('Formato de temporada inválido (debe ser YYYY-MM)');
    }

    if (!Array.isArray(prizes) || prizes.length === 0 || prizes.length > 3) {
      throw new LeagueValidationError('Los premios deben ser una lista de 1 a 3 elementos');
    }

    const seenPositions = new Set();
    const validatedPrizes = [];

    for (const p of prizes) {
      const pos = parseInt(p.position, 10);
      if (![1, 2, 3].includes(pos)) {
        throw new LeagueValidationError('La posición del premio debe ser 1, 2 o 3');
      }
      if (seenPositions.has(pos)) {
        throw new LeagueValidationError('No se pueden repetir las posiciones de los premios');
      }
      seenPositions.add(pos);

      if (!p.title || typeof p.title !== 'string' || p.title.trim().length < 2 || p.title.trim().length > 60) {
        throw new LeagueValidationError('El título del premio debe tener entre 2 y 60 caracteres');
      }

      if (p.description && (typeof p.description !== 'string' || p.description.trim().length > 160)) {
        throw new LeagueValidationError('La descripción del premio no puede superar los 160 caracteres');
      }

      validatedPrizes.push({
        position: pos,
        title: p.title.trim(),
        description: p.description ? p.description.trim() : ''
      });
    }

    // Ordenar premios por posición ascendente (1, 2, 3)
    validatedPrizes.sort((a, b) => a.position - b.position);

    const existingSeason = await this.leagueSeasonRepository.findBySeason(season);
    if (existingSeason && existingSeason.status === 'closed') {
      throw new ConflictError('No se pueden modificar premios de una temporada cerrada');
    }

    return this.leagueSeasonRepository.updatePrizes(season, validatedPrizes);
  }
}
