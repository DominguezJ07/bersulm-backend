/**
 * Interface for League Product Repository
 */
export class ILeagueProductRepository {
  /**
   * @param {Object} _data
   * @returns {Promise<Object>}
   */
  async create(_data) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<Object|null>}
   */
  async findById(_id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<{ imageUrl?: string|null, image?: { url?: string|null } }|null>}
   */
  async findImageById(_id) {
    throw new Error('Método no implementado');
  }

  /**
   * @param {Object} [_options]
   * @param {boolean} [_options.activeOnly]
   * @returns {Promise<Object[]>}
   */
  async findAll(_options = {}) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @param {Object} _data
   * @returns {Promise<Object|null>}
   */
  async update(_id, _data) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<boolean>}
   */
  async delete(_id) {
    throw new Error('Method not implemented');
  }

  /**
   * Check if a product has movements in league_entries
   * @param {string} _id
   * @returns {Promise<boolean>}
   */
  async hasMovements(_id) {
    throw new Error('Method not implemented');
  }
}
