import { currentSeason, seasonEndsAt, TOP_PUBLIC } from '../domain/LeagueRules.js';

export class GetCurrentLeagueUseCase {
  /**
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   * @param {import('../domain/ILeagueSeasonRepository').ILeagueSeasonRepository} [leagueSeasonRepository]
   */
  constructor(leagueStandingRepository, leagueSeasonRepository = null) {
    this.leagueStandingRepository = leagueStandingRepository;
    this.leagueSeasonRepository = leagueSeasonRepository;
  }

  /**
   * @param {Object} [options]
   * @param {string} [options.userId]
   * @returns {Promise<{ season: string, status: string, endsAt: string, top: Array<Object>, me: Object|null, prizes: Array<any> }>}
   */
  async execute({ userId = null } = {}) {
    const season = currentSeason();
    const endsAt = seasonEndsAt(season);

    const [top, seasonDoc] = await Promise.all([
      this.leagueStandingRepository.findTop(season, TOP_PUBLIC),
      this.leagueSeasonRepository ? this.leagueSeasonRepository.findOrCreate(season) : null
    ]);

    let me = null;
    if (userId) {
      const myPosition = await this.leagueStandingRepository.findPosition(season, userId);
      if (myPosition) {
        me = {
          position: myPosition.position,
          points: myPosition.points
        };
      } else {
        me = {
          position: null,
          points: 0
        };
      }
    }

    return {
      season,
      status: seasonDoc?.status || 'open',
      endsAt,
      top,
      me,
      prizes: seasonDoc?.prizes || []
    };
  }
}
