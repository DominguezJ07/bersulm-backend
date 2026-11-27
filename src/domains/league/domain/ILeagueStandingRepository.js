/**
 * @interface ILeagueStandingRepository
 */
export class ILeagueStandingRepository {
  /**
   * @param {string} _season
   * @param {string} _userId
   * @param {number} _points
   * @param {Date} [_at]
   * @param {Object} [_session]
   * @returns {Promise<Object>}
   */
  async increment(_season, _userId, _points, _at = new Date(), _session = null) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _season
   * @param {number} [_limit=20]
   * @returns {Promise<Array<{ position: number, userId: string, displayName: string, memberCode: string|null, points: number }>>}
   */
  async findTop(_season, _limit = 20) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _season
   * @param {string} _userId
   * @returns {Promise<{ position: number, points: number }|null>}
   */
  async findPosition(_season, _userId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _season
   * @param {string} _userId
   * @returns {Promise<number>}
   */
  async getPoints(_season, _userId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _season
   * @param {Array<{ userId: string, totalPoints: number, lastPointAt: Date }>} _totals
   * @returns {Promise<number>}
   */
  async replaceSeasonStandings(_season, _totals) {
    throw new Error('Not implemented');
  }

  /**
   * @param {Object} _options
   * @param {string} _options.season
   * @param {string} [_options.q]
   * @param {number} [_options.page=1]
   * @param {number} [_options.limit=20]
   * @returns {Promise<{ standings: Object[], total: number, page: number, totalPages: number }>}
   */
  async findAdminStandings(_options) {
    throw new Error('Not implemented');
  }
}
