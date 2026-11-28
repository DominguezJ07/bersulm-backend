/**
 * @interface ILoyaltyRepository
 */
export class ILoyaltyRepository {
  /**
   * @param {string} _userId
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard | null>}
   */
  async findByUserId(_userId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard | null>}
   */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./LoyaltyCard.entity').LoyaltyCard} _card
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard>}
   */
  async save(_card) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./LoyaltyCard.entity').LoyaltyCard} _card
   * @param {Object} [_extraConditions]
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard>}
   */
  async update(_card, _extraConditions = {}) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @param {string} _rewardId
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard>}
   */
  async useReward(_userId, _rewardId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard>}
   */
  async addVisit(_userId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard>}
   */
  async incrementVisit(_userId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @param {number} [_threshold]
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard | null>}
   */
  async markRewardPendingIfReached(_userId, _threshold = 5) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard>}
   */
  async resetCard(_userId) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string[]} _userIds
   * @returns {Promise<import('./LoyaltyCard.entity').LoyaltyCard[]>}
   */
  async findByUserIds(_userIds) {
    throw new Error('Not implemented');
  }
}
