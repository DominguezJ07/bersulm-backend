import { ConflictError, NotFoundError } from '../../../shared/domain/DomainError.js';
import { LeagueValidationError } from '../domain/LeagueErrors.js';

export class ReopenSeasonUseCase {
  /**
   * @param {import('../domain/ILeagueSeasonRepository.js').ILeagueSeasonRepository} leagueSeasonRepository
   */
  constructor(leagueSeasonRepository) {
    this.leagueSeasonRepository = leagueSeasonRepository;
  }

  /**
   * @param {{ season: string, adminId: string }} params
   * @returns {Promise<Object>}
   */
  async execute({ season, adminId }) {
    if (!season || !/^\d{4}-(0[1-9]|1[0-2])$/.test(season)) {
      throw new LeagueValidationError('Formato de temporada inválido (debe ser YYYY-MM)');
    }

    const reopened = await this.leagueSeasonRepository.reopenSeason(season, { reopenedBy: adminId });
    if (reopened) return reopened;

    if (!(await this.leagueSeasonRepository.findBySeason(season))) {
      throw new NotFoundError('Temporada no encontrada');
    }
    throw new ConflictError('Solo se puede reabrir una temporada cerrada');
  }
}
