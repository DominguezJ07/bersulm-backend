/**
 * @interface ILoginAttemptRepository
 */
export class ILoginAttemptRepository {
  /**
   * @param {string} _key
   * @returns {Promise<{count: number, lockedUntil: Date|null} | null>}
   */
  async getStatus(_key) {
    throw new Error('Método no implementado');
  }

  /**
   * @param {string} _key
   * @returns {Promise<void>}
   */
  async registerFailure(_key) {
    throw new Error('Método no implementado');
  }

  /**
   * @param {string} _key
   * @returns {Promise<void>}
   */
  async reset(_key) {
    throw new Error('Método no implementado');
  }
}
