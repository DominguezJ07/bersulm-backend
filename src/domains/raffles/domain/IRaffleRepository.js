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
   * @param {{ status?: string, isTest?: boolean|string, skip?: number, limit?: number }} [options]
   * @returns {Promise<{ raffles: import('./Raffle.entity').Raffle[], total: number }>}
   */
  async findAdmin(options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {{ skip?: number, limit?: number }} [options]
   * @returns {Promise<{ raffles: import('./Raffle.entity').Raffle[], total: number }>}
   */
  async findCompletedPublic(options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} month
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async findByMonth(month) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async findById(id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {object} raffleData
   * @returns {Promise<import('./Raffle.entity').Raffle>}
   */
  async create(raffleData) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @param {object} data
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async updateById(id, data) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Raffle.entity').Raffle} raffle
   * @returns {Promise<import('./Raffle.entity').Raffle>}
   */
  async save(raffle) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Raffle.entity').Raffle} raffle
   * @returns {Promise<import('./Raffle.entity').Raffle>}
   */
  async update(raffle) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} raffleId
   * @param {Array<{ name: string, userId?: string|null, order?: number }>} entries
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async addParticipants(raffleId, entries) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} raffleId
   * @param {string} participantId
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async removeParticipant(raffleId, participantId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} raffleId
   * @param {{ winner: object, winnerId: string|null, draw: object }} drawData
   * @returns {Promise<import('./Raffle.entity').Raffle | null>}
   */
  async completeDraw(raffleId, drawData) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} raffleId
   * @returns {Promise<Array<{ participantId: string, name: string, userId: string|null }>>}
   */
  async getParticipantPool(raffleId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<void>}
   */
  async deleteById(id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} userId
   * @returns {Promise<Array<{ raffleId: string, prizeName: string, spunAt: Date }>>}
   */
  async findWinsByUserId(userId) {
    throw new Error('Not implemented');
  }
}
