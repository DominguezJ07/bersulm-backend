/**
 * @interface IUserStatusCache
 */
export class IUserStatusCache {
  /**
   * @param {string} _userId
   * @param {boolean} _isActive
   */
  set(_userId, _isActive) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   */
  invalidate(_userId) {
    throw new Error('Not implemented');
  }
}
