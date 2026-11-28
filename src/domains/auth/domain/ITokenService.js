/**
 * @interface ITokenService
 */
export class ITokenService {
  /**
   * @param {Object} _payload
   * @returns {string}
   */
  generateAccessToken(_payload) {
    throw new Error('Not implemented');
  }

  /**
   * @param {Object} _payload
   * @returns {string}
   */
  generateRefreshToken(_payload) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _token
   * @returns {Object}
   */
  verifyAccessToken(_token) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _token
   * @returns {Object}
   */
  verifyRefreshToken(_token) {
    throw new Error('Not implemented');
  }
}
