/**
 * @interface IUserRepository
 */
export class IUserRepository {
  /**
   * @param {string} email
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async findByEmail(email) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async findById(id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {import('./User.entity').User} user
   * @returns {Promise<import('./User.entity').User>}
   */
  async save(user) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {import('./User.entity').User} user
   * @returns {Promise<import('./User.entity').User>}
   */
  async update(user) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} query
   * @param {number} [limit]
   * @returns {Promise<import('./User.entity').User[]>}
   */
  async search(query, limit) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} userId
   * @param {string} fcmToken
   * @returns {Promise<import('./User.entity').User>}
   */
  async addFcmToken(userId, fcmToken) {
    throw new Error('Method not implemented');
  }

  /**
   * @returns {Promise<Array<{ fcmTokens: string[] }>>}
   */
  async findAllWithFcmTokens() {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} userId
   * @param {{ month: number, day: number } | null} birthday
   * @returns {Promise<import('./User.entity').User>}
   */
  async setBirthday(userId, birthday) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} userId
   * @param {string} memberCode
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async assignMemberCodeIfMissing(userId, memberCode) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {object} params
   * @returns {Promise<{ users: import('./User.entity').User[], total: number }>}
   */
  async findClientsPaginated(params) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {Date} [startOfMonth]
   * @returns {Promise<{ totalClients: number, newThisMonth: number, blocked: number, missingCodes: number }>}
   */
  async countClientsSummary(startOfMonth) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @param {boolean} isActive
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async setActive(id, isActive) {
    throw new Error('Method not implemented');
  }

  /**
   * @returns {Promise<import('./User.entity').User[]>}
   */
  async findClientsWithoutCode() {
    throw new Error('Method not implemented');
  }
}
