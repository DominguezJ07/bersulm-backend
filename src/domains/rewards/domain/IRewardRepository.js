/**
 * @interface IRewardRepository
 */
export class IRewardRepository {
  /**
   * @returns {Promise<import('./Reward.entity').Reward[]>}
   */
  async findAll() {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<import('./Reward.entity').Reward | null>}
   */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Reward.entity').Reward} _reward
   * @returns {Promise<import('./Reward.entity').Reward>}
   */
  async save(_reward) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Reward.entity').Reward} _reward
   * @returns {Promise<import('./Reward.entity').Reward>}
   */
  async update(_reward) {
    throw new Error('Not implemented');
  }

  /**
   * @returns {Promise<import('./Reward.entity').Reward[]>}
   */
  async findLoyaltyRewards() {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @returns {Promise<void>}
   */
  async delete(_id) {
    throw new Error('Not implemented');
  }
}
