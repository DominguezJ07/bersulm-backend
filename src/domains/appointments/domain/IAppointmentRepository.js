/**
 * @interface IAppointmentRepository
 */
export class IAppointmentRepository {
  /**
   * @param {string} id
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async findById(id) {
    throw new Error('Not implemented');
  }

  /**
   * Find appointments by user ID with pagination
   * @param {string} userId
   * @param {{ skip?: number, limit?: number }} [options]
   * @returns {Promise<{ appointments: import('./Appointment.entity').Appointment[], total: number }>}
   */
  async findByUserId(userId, options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} date
   * @returns {Promise<import('./Appointment.entity').Appointment[]>}
   */
  async findByDate(date) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} date
   * @returns {Promise<string[]>} - Returns array of 'HH:mm'
   */
  async findBlockedSlots(date) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Appointment.entity').Appointment} appointment
   * @returns {Promise<import('./Appointment.entity').Appointment>}
   */
  async save(appointment) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Appointment.entity').Appointment} appointment
   * @returns {Promise<import('./Appointment.entity').Appointment>}
   */
  async update(appointment) {
    throw new Error('Not implemented');
  }

  /**
   * Updates status atomically if current status matches expectedStatus
   * @param {string} id
   * @param {string|string[]} expectedStatus
   * @param {string} newStatus
   * @param {Object} [additionalFields]
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async updateStatusIfCurrent(id, expectedStatus, newStatus, additionalFields = {}) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @param {number} points
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async setLeaguePointsAwarded(id, points) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @param {string} [reason]
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async cancel(id, reason) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} month - formato 'YYYY-MM'
   * @returns {Promise<string[]>}
   */
  async findCompletedUsersByMonth(month) {
    throw new Error('Not implemented');
  }

  /**
   * Count all appointments
   * @returns {Promise<number>}
   */
  async countAll() {
    throw new Error('Not implemented');
  }

  /**
   * Count birthday discounts used by a user in a calendar year
   * @param {string} userId
   * @param {number} year
   * @returns {Promise<number>}
   */
  async countBirthdayDiscountsByUserAndYear(userId, year) {
    throw new Error('Not implemented');
  }

  /**
   * Count appointments by month
   * @param {string} month - Format YYYY-MM
   * @returns {Promise<number>}
   */
  async countByMonth(month) {
    throw new Error('Not implemented');
  }

  /**
   * Count appointments grouped by status
   * @returns {Promise<{pending: number, confirmed: number, completed: number, cancelled: number}>}
   */
  async countByStatus() {
    throw new Error('Not implemented');
  }

  /**
   * Count appointments by date excluding cancelled
   * @param {string} date - Format YYYY-MM-DD
   * @returns {Promise<number>}
   */
  async countByDate(date) {
    throw new Error('Not implemented');
  }

  /**
   * Find all appointments with pagination and filters (admin only)
   * @param {{ skip?: number, limit?: number, status?: string|null, date?: string|null, userIds?: string[]|null, sort?: string }} [options]
   * @returns {Promise<{ appointments: Object[], total: number }>}
   */
  async findAll(options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string[]} userIds
   * @param {string} [refDate]
   * @param {string} [refTime]
   * @returns {Promise<Map<string, { appointmentsTotal: number, completed: number, lastVisitDate: string|null, nextAppointment: { date: string, time: string }|null }>>}
   */
  async statsByUserIds(userIds, refDate, refTime) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} userId
   * @param {string} [refDate]
   * @param {string} [refTime]
   * @returns {Promise<{ appointmentsTotal: number, completed: number, cancelled: number, pending: number, totalSpent: number, lastVisitDate: string|null, nextAppointment: { date: string, time: string }|null }>}
   */
  async statsForUser(userId, refDate, refTime) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} userId
   * @param {number} [limit]
   * @returns {Promise<Array<{ _id: string, date: string, time: string, status: string, serviceName: string, totalPrice: number, discountReason: string|null }>>}
   */
  async findRecentByUser(userId, limit = 20) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} id
   * @param {boolean} value
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async setLoyaltyVisitAdded(id, value) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} sinceIso
   * @returns {Promise<number>}
   */
  async countActiveClientsLast90Days(sinceIso) {
    throw new Error('Not implemented');
  }
}
