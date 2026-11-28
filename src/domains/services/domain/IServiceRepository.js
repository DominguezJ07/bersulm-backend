/**
 * @interface IServiceRepository
 */
export class IServiceRepository {
  /**
   * @returns {Promise<import('./Service.entity').Service[]>}
   */
  async findAll() {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<import('./Service.entity').Service | null>}
   */
  async findById(_id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _category
   * @returns {Promise<import('./Service.entity').Service[]>}
   */
  async findByCategory(_category) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {import('./Service.entity').Service} _service
   * @returns {Promise<import('./Service.entity').Service>}
   */
  async save(_service) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {import('./Service.entity').Service} _service
   * @returns {Promise<import('./Service.entity').Service>}
   */
  async update(_service) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<void>}
   */
  async delete(_id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @param {number} _leaguePoints
   * @returns {Promise<import('./Service.entity').Service | null>}
   */
  async updateLeaguePoints(_id, _leaguePoints) {
    throw new Error('Method not implemented');
  }
}
