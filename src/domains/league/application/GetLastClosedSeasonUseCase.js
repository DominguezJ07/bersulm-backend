import { maskName } from '../../../shared/domain/maskName.js';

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

    const maskedWinners = (season.winners || []).map((w) => ({
      position: w.position,
      userId: w.userId?.toString ? w.userId.toString() : w.userId,
      displayName: maskName(w.name),
      memberCode: w.memberCode || null,
      points: w.points
    }));

    return {
      season: season.season,
      status: season.status,
      closedAt: season.closedAt,
      prizes: season.prizes || [],
      winners: maskedWinners
    };
  }
}
