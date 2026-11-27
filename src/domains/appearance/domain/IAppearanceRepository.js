/**
 * @interface IAppearanceRepository
 */
export class IAppearanceRepository {
  /**
   * @returns {Promise<{ themeKey: string, until: Date | null } | null>}
   */
  async getManual() {
    throw new Error('Not implemented');
  }

  /**
   * @param {{ themeKey: string, until: Date | null, userId?: string }} params
   * @returns {Promise<{ themeKey: string, until: Date | null }>}
   */
  async setManual(_params) {
    throw new Error('Not implemented');
  }

  /**
   * @returns {Promise<{ themeKey: null, until: null }>}
   */
  async clearManual() {
    throw new Error('Not implemented');
  }

  /**
   * @param {{ fromDate?: Date }} [filter]
   * @returns {Promise<Array<Object>>}
   */
  async listSchedules(_filter) {
    throw new Error('Not implemented');
  }

  /**
   * @param {Date} [now]
   * @returns {Promise<Array<Object>>}
   */
  async findActiveSchedules(_now) {
    throw new Error('Not implemented');
  }

  /**
   * @param {Date} startsAt
   * @param {Date} endsAt
   * @returns {Promise<Array<Object>>}
   */
  async findOverlapping(_startsAt, _endsAt) {
    throw new Error('Not implemented');
  }

  /**
   * @param {{ themeKey: string, label?: string, startsAt: Date, endsAt: Date, userId?: string }} data
   * @returns {Promise<Object>}
   */
  async createSchedule(_data) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async deleteSchedule(_id) {
    throw new Error('Not implemented');
  }
}
