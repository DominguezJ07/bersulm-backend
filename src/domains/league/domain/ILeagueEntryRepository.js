/**
 * @interface ILeagueEntryRepository
 */
export class ILeagueEntryRepository {
  /**
   * @param {Object} _entry
   * @param {Object} [_session]
   * @returns {Promise<Object>}
   */
  async create(_entry, _session = null) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _season
   * @param {string} _userId
   * @param {Object} [_options]
   * @param {number} [_options.page=1]
   * @param {number} [_options.limit=20]
   * @returns {Promise<{ entries: Object[], total: number, page: number, totalPages: number }>}
   */
  async findBySeasonAndUser(_season, _userId, _options = {}) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<Object|null>}
   */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @param {string} _revertId
   * @returns {Promise<Object|null>}
   */
  async markReverted(_id, _revertId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {Object} [_filter]
   * @param {string} [_filter.season]
   * @param {string} [_filter.userId]
   * @param {number} [_filter.page=1]
   * @param {number} [_filter.limit=20]
   * @returns {Promise<{ entries: Object[], total: number, page: number, totalPages: number }>}
   */
  async findAdminEntries(_filter = {}) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _season
   * @returns {Promise<Array<{ userId: string, totalPoints: number, lastPointAt: Date }>>}
   */
  async sumBySeason(_season) {
    throw new Error('Not implemented');
  }
}
