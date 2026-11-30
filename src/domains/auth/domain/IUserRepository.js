/**
 * @interface IUserRepository
 */
export class IUserRepository {
  /**
   * @param {string} _email
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async findByEmail(_email) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async findById(_id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {import('./User.entity').User} _user
   * @returns {Promise<import('./User.entity').User>}
   */
  async save(_user) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {import('./User.entity').User} _user
   * @returns {Promise<import('./User.entity').User>}
   */
  async update(_user) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _query
   * @param {number} [_limit]
   * @returns {Promise<import('./User.entity').User[]>}
   */
  async search(_query, _limit) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _userId
   * @param {string} _fcmToken
   * @returns {Promise<import('./User.entity').User>}
   */
  async addFcmToken(_userId, _fcmToken) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _userId
   * @returns {Promise<string[]>}
   */
  async findFcmTokensByUserId(_userId) {
    throw new Error('Método no implementado');
  }

  /**
   * @param {string} _userId
   * @param {string[]} _tokens
   * @returns {Promise<void>}
   */
  async removeFcmTokens(_userId, _tokens) {
    throw new Error('Método no implementado');
  }

  /**
   * @returns {Promise<Array<{ fcmTokens: string[] }>>}
   */
  async findAllWithFcmTokens() {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _userId
   * @param {{ month: number, day: number } | null} _birthday
   * @param {{ isAdmin?: boolean }} [_options]
   * @returns {Promise<import('./User.entity').User|null>}
   */
  async setBirthday(_userId, _birthday, _options) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _userId
   * @param {string} _memberCode
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async assignMemberCodeIfMissing(_userId, _memberCode) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {object} _params
   * @returns {Promise<{ users: import('./User.entity').User[], total: number }>}
   */
  async findClientsPaginated(_params) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {Date} [_startOfMonth]
   * @returns {Promise<{ totalClients: number, newThisMonth: number, blocked: number, missingCodes: number }>}
   */
  async countClientsSummary(_startOfMonth) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} _id
   * @param {boolean} _isActive
   * @returns {Promise<import('./User.entity').User | null>}
   */
  async setActive(_id, _isActive) {
    throw new Error('Method not implemented');
  }

  /**
   * @returns {Promise<import('./User.entity').User[]>}
   */
  async findClientsWithoutCode() {
    throw new Error('Method not implemented');
  }
}
