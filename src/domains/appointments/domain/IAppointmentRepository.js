/**
 * @interface IAppointmentRepository
 */
export class IAppointmentRepository {
  /**
   * @param {string} _id
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /**
   * Find appointments by user ID with pagination
   * @param {string} _userId
   * @param {{ skip?: number, limit?: number }} [_options]
   * @returns {Promise<{ appointments: import('./Appointment.entity').Appointment[], total: number }>}
   */
  async findByUserId(_userId, _options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @param {{ date: string, time: string }} _now
   * @returns {Promise<number>}
   */
  async countActiveByUser(_userId, _now) {
    throw new Error('Método no implementado');
  }

  /**
   * @param {string} _date
   * @returns {Promise<import('./Appointment.entity').Appointment[]>}
   */
  async findByDate(_date) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _date
   * @returns {Promise<string[]>} - Returns array of 'HH:mm'
   */
  async findBlockedSlots(_date) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Appointment.entity').Appointment} _appointment
   * @returns {Promise<import('./Appointment.entity').Appointment>}
   */
  async save(_appointment) {
    throw new Error('Not implemented');
  }

  /**
   * @param {import('./Appointment.entity').Appointment} _appointment
   * @returns {Promise<import('./Appointment.entity').Appointment>}
   */
  async update(_appointment) {
    throw new Error('Not implemented');
  }

  /**
   * Updates status atomically if current status matches expectedStatus
   * @param {string} _id
   * @param {string|string[]} _expectedStatus
   * @param {string} _newStatus
   * @param {Object} [_additionalFields]
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async updateStatusIfCurrent(_id, _expectedStatus, _newStatus, _additionalFields = {}) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @param {number} _points
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async setLeaguePointsAwarded(_id, _points) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @param {string} [_reason]
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async cancel(_id, _reason) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _month - formato 'YYYY-MM'
   * @returns {Promise<string[]>}
   */
  async findCompletedUsersByMonth(_month) {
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
   * @param {string} _userId
   * @param {number} _year
   * @returns {Promise<number>}
   */
  async countBirthdayDiscountsByUserAndYear(_userId, _year) {
    throw new Error('Not implemented');
  }

  /**
   * Count appointments by month
   * @param {string} _month - Format YYYY-MM
   * @returns {Promise<number>}
   */
  async countByMonth(_month) {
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
   * @param {string} _date - Format YYYY-MM-DD
   * @returns {Promise<number>}
   */
  async countByDate(_date) {
    throw new Error('Not implemented');
  }

  /**
   * Find all appointments with pagination and filters (admin only)
   * @param {{ skip?: number, limit?: number, status?: string|null, date?: string|null, userIds?: string[]|null, sort?: string }} [_options]
   * @returns {Promise<{ appointments: Object[], total: number }>}
   */
  async findAll(_options) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string[]} _userIds
   * @param {string} [_refDate]
   * @param {string} [_refTime]
   * @returns {Promise<Map<string, { appointmentsTotal: number, completed: number, lastVisitDate: string|null, nextAppointment: { date: string, time: string }|null }>>}
   */
  async statsByUserIds(_userIds, _refDate, _refTime) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @param {string} [_refDate]
   * @param {string} [_refTime]
   * @returns {Promise<{ appointmentsTotal: number, completed: number, cancelled: number, pending: number, totalSpent: number, lastVisitDate: string|null, nextAppointment: { date: string, time: string }|null }>}
   */
  async statsForUser(_userId, _refDate, _refTime) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @param {number} [_limit]
   * @returns {Promise<Array<{ _id: string, date: string, time: string, status: string, serviceName: string, totalPrice: number, discountReason: string|null }>>}
   */
  async findRecentByUser(_userId, _limit = 20) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _id
   * @param {boolean} _value
   * @returns {Promise<import('./Appointment.entity').Appointment | null>}
   */
  async setLoyaltyVisitAdded(_id, _value) {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _sinceIso
   * @returns {Promise<number>}
   */
  async countActiveClientsLast90Days(_sinceIso) {
    throw new Error('Not implemented');
  }
}
