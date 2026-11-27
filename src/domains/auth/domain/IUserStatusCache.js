/**
 * @interface IUserStatusCache
 */
export class IUserStatusCache {
  /**
   * @param {string} userId
   * @param {boolean} isActive
   */
  set(userId, isActive) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} userId
   */
  invalidate(userId) {
    throw new Error('Not implemented');
  }
}
