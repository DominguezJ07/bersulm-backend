import { LeagueValidationError } from '../domain/LeagueErrors.js';

export class GetSeasonUseCase {
  /**
   * @param {import('../domain/ILeagueSeasonRepository').ILeagueSeasonRepository} leagueSeasonRepository
   */
  constructor(leagueSeasonRepository) {
    this.leagueSeasonRepository = leagueSeasonRepository;
  }

  /**
   * @param {Object} params
   * @param {string} params.season
   * @returns {Promise<Object>}
   */
  async execute({ season }) {
    if (!season || !/^\d{4}-(0[1-9]|1[0-2])$/.test(season)) {
      throw new LeagueValidationError('Formato de temporada inválido (debe ser YYYY-MM)');
    }

    return this.leagueSeasonRepository.findOrCreate(season);
  }
}
