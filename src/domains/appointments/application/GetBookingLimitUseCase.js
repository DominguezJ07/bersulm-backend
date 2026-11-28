import env from '../../../config/env.js';
import { nowInTimezone } from '../../../shared/domain/timezone.js';
import { MAX_ACTIVE_APPOINTMENTS } from '../domain/BookingRules.js';

export class GetBookingLimitUseCase {
  /**
   * @param {import('../domain/IAppointmentRepository.js').IAppointmentRepository} appointmentRepository
   */
  constructor(appointmentRepository) {
    this.appointmentRepository = appointmentRepository;
  }

  /**
   * @param {{ userId: string, role: string }} params
   * @returns {Promise<{ active: number, max: number|null, canBook: boolean }>}
   */
  async execute({ userId, role }) {
    const active = await this.appointmentRepository.countActiveByUser(userId, nowInTimezone(env.APP_TIMEZONE));
    const max = role === 'admin' ? null : MAX_ACTIVE_APPOINTMENTS;
    return { active, max, canBook: max === null || active < max };
  }
}
