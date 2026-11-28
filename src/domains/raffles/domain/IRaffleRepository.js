/**
 * @interface IRaffleRepository
 */
export class IRaffleRepository {
  /**
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async findNextPublic() {
    throw new Error('Not implemented');
  }

  /**
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async findCurrent() {
    throw new Error('Not implemented');
  }

  /**
   * @param {{ status?: string, isTest?: boolean|string, skip?: number, limit?: number }} [_options]
   * @returns {Promise<{ raffles: import('./Raffle.entity').Raffle[], total: number }>}
   */
  async findAdmin(_options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {{ skip?: number, limit?: number }} [_options]
   * @returns {Promise<{ raffles: import('./Raffle.entity').Raffle[], total: number }>}
   */
  async findCompletedPublic(_options) {
    throw new Error('Not implemented');
  }

  /**
   * @returns {Promise<{ raffleId: string, winner: { name?: string, memberCode?: string|null } } | null>}
   */
  async findLastCompletedPublic() {
    throw new Error('Método no implementado');
  }

  /**
   * @param {string} _month
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async findByMonth(_month) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {object} _raffleData
   * @returns {Promise<import('./Raffle.entity').Raffle>}
   */
  async create(_raffleData) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @param {object} _data
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async updateById(_id, _data) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Raffle.entity').Raffle} _raffle
   * @returns {Promise<import('./Raffle.entity').Raffle>}
   */
  async save(_raffle) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Raffle.entity').Raffle} _raffle
   * @returns {Promise<import('./Raffle.entity').Raffle>}
   */
  async update(_raffle) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _raffleId
   * @param {Array<{ name: string, userId?: string|null, order?: number }>} _entries
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async addParticipants(_raffleId, _entries) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _raffleId
   * @param {string} _participantId
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async removeParticipant(_raffleId, _participantId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _raffleId
   * @param {{ winner: object, winnerId: string|null, draw: object }} _drawData
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async completeDraw(_raffleId, _drawData) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _raffleId
   * @returns {Promise<Array<{ participantId: string, name: string, userId: string|null }>>}
   */
  async getParticipantPool(_raffleId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<void>}
   */
  async deleteById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @returns {Promise<Array<{ raffleId: string, prizeName: string, spunAt: Date }>>}
   */
  async findWinsByUserId(_userId) {
    throw new Error('Not implemented');
  }
}
