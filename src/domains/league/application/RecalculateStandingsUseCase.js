import { LeagueValidationError } from '../domain/LeagueErrors.js';

export class RecalculateStandingsUseCase {
  /**
   * @param {import('../domain/ILeagueEntryRepository').ILeagueEntryRepository} leagueEntryRepository
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   */
  constructor(leagueEntryRepository, leagueStandingRepository) {
    this.leagueEntryRepository = leagueEntryRepository;
    this.leagueStandingRepository = leagueStandingRepository;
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

    const totals = await this.leagueEntryRepository.sumBySeason(season);
    const updatedCount = await this.leagueStandingRepository.replaceSeasonStandings(season, totals);

    return {
      season,
      recalculatedUsers: updatedCount,
      totals
    };
  }
}
