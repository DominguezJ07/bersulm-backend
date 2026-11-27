import { currentSeason } from '../domain/LeagueRules.js';

export class GetMyEntriesUseCase {
  /**
   * @param {import('../domain/ILeagueEntryRepository').ILeagueEntryRepository} leagueEntryRepository
   */
  constructor(leagueEntryRepository) {
    this.leagueEntryRepository = leagueEntryRepository;
  }

  /**
   * @param {Object} params
   * @param {string} params.userId
   * @param {string} [params.season]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   */
  async execute({ userId, season = null, page = 1, limit = 20 }) {
    const targetSeason = season || currentSeason();
    const result = await this.leagueEntryRepository.findBySeasonAndUser(targetSeason, userId, {
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(50, Math.max(1, parseInt(limit, 10) || 20))
    });
    return {
      season: targetSeason,
      ...result
    };
  }
}
