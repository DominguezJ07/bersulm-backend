import { mapLeagueWinners } from '../domain/LeagueRules.js';

export class GetLastClosedSeasonUseCase {
  /**
   * @param {import('../domain/ILeagueSeasonRepository').ILeagueSeasonRepository} leagueSeasonRepository
   */
  constructor(leagueSeasonRepository) {
    this.leagueSeasonRepository = leagueSeasonRepository;
  }

  /**
   * @returns {Promise<Object>}
   */
  async execute() {
    const season = await this.leagueSeasonRepository.findLastClosed();
    if (!season) {
      return {
        season: null,
        status: 'closed',
        prizes: [],
        winners: []
      };
    }

    return {
      season: season.season,
      status: season.status,
      closedAt: season.closedAt,
      prizes: season.prizes || [],
      winners: mapLeagueWinners(season.winners)
    };
  }
}
