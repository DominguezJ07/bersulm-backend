import { todayInTimezone } from '../../../../shared/domain/dateUtils.js';
import env from '../../../../config/env.js';

export class GetClientsSummaryUseCase {
  /**
   * @param {import('../../domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../../../appointments/domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   */
  constructor(userRepository, appointmentRepository) {
    this.userRepository = userRepository;
    this.appointmentRepository = appointmentRepository;
  }

  async execute() {
    const tz = env.APP_TIMEZONE || 'America/Bogota';
    const tzOffset = process.env.APP_TZ_OFFSET || '-05:00';
    const today = todayInTimezone(tz);

    const startOfMonth = new Date(`${today.year}-${String(today.month).padStart(2, '0')}-01T00:00:00${tzOffset}`);

    const now = new Date();
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgoIso = ninetyDaysAgo.toISOString().slice(0, 10);

    const [userSummary, activeLast90Days] = await Promise.all([
      this.userRepository.countClientsSummary(startOfMonth),
      this.appointmentRepository.countActiveClientsLast90Days(ninetyDaysAgoIso)
    ]);

    return {
      totalClients: userSummary.totalClients || 0,
      newThisMonth: userSummary.newThisMonth || 0,
      activeLast90Days: activeLast90Days || 0,
      blocked: userSummary.blocked || 0,
      missingCodes: userSummary.missingCodes || 0
    };
  }
}
