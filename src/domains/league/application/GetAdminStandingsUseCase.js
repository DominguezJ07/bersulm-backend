import { currentSeason } from '../domain/LeagueRules.js';

export class GetAdminStandingsUseCase {
  /**
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   */
  constructor(leagueStandingRepository) {
    this.leagueStandingRepository = leagueStandingRepository;
  }

  /**
   * @param {Object} params
   * @param {string} [params.season]
   * @param {string} [params.q]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @returns {Promise<Object>}
   */
  async execute({ season = null, q = null, page = 1, limit = 20 }) {
    const targetSeason = season || currentSeason();
    return this.leagueStandingRepository.findAdminStandings({
      season: targetSeason,
      q,
      page,
      limit
    });
  }
}
