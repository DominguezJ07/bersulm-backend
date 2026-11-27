import { todayInTimezone } from '../../../shared/domain/dateUtils.js';
import env from '../../../config/env.js';

export class GetAppointmentStatsUseCase {
  constructor(appointmentRepository) {
    this.appointmentRepository = appointmentRepository;
  }

  async execute() {
    const today = todayInTimezone(env.APP_TIMEZONE);
    const currentMonth = `${today.year}-${String(today.month).padStart(2, '0')}`;

    const [total, thisMonth, todayCount, byStatus] = await Promise.all([
      this.appointmentRepository.countAll(),
      this.appointmentRepository.countByMonth(currentMonth),
      this.appointmentRepository.countByDate(today.iso),
      this.appointmentRepository.countByStatus()
    ]);

    return {
      total,
      thisMonth,
      today: todayCount,
      byStatus: {
        pending: byStatus.pending || 0,
        confirmed: byStatus.confirmed || 0,
        completed: byStatus.completed || 0,
        cancelled: byStatus.cancelled || 0
      }
    };
  }
}
