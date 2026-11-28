/**
 * Interface for League Season Repository
 */
export class ILeagueSeasonRepository {
  /**
   * @param {string} _season
   * @returns {Promise<Object|null>}
   */
  async findBySeason(_season) {
    throw new Error('Method not implemented');
  }

  /**
   * Finds or creates an open season
   * @param {string} _season
   * @returns {Promise<Object>}
   */
  async findOrCreate(_season) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _season
   * @param {Array<{ position: number, title: string, description: string }>} _prizes
   * @returns {Promise<Object|null>}
   */
  async updatePrizes(_season, _prizes) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _season
   * @param {Object} _closeData
   * @param {Array<Object>} _closeData.winners
   * @param {string} _closeData.closedBy
   * @param {Date} [_closeData.closedAt]
   * @param {Date|null} [_closeData.reopenedAt]
   * @returns {Promise<Object|null>}
   */
  async closeSeason(_season, _closeData) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _season
   * @param {{ reopenedBy: string, reopenedAt?: Date }} _reopenData
   * @returns {Promise<Object|null>}
   */
  async reopenSeason(_season, _reopenData) {
    throw new Error('Método no implementado');
  }

  /**
   * Returns the most recently closed season
   * @returns {Promise<Object|null>}
   */
  async findLastClosed() {
    throw new Error('Method not implemented');
  }
}
