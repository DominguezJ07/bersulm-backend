import { Birthday } from '../../auth/domain/Birthday.js';
import { DISCOUNT_PERCENT, ELIGIBLE_CATEGORIES } from '../domain/BirthdayDiscountPolicy.js';
import { todayInTimezone } from '../../../shared/domain/dateUtils.js';
import env from '../../../config/env.js';

export class GetBirthdayPerkUseCase {
  /**
   * @param {import('../../auth/domain/IUserRepository').IUserRepository} userRepository
   * @param {import('../domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   */
  constructor(userRepository, appointmentRepository) {
    this.userRepository = userRepository;
    this.appointmentRepository = appointmentRepository;
  }

  /**
   * @param {{ userId: string, date?: string }} params
   * @returns {Promise<{ eligibleForDate: boolean, available: boolean, discountPercent: number, eligibleCategories: string[], usedThisYear: boolean }>}
   */
  async execute({ userId, date }) {
    const user = await this.userRepository.findById(userId);
    const birthday = user?.birthday || null;

    const [year, month, day] = date?.split('-').map(Number) ?? [];
    const targetDate = date ? { year, month, day } : todayInTimezone(env.APP_TIMEZONE);
    const eligibleForDate = !!birthday && Birthday.matches(birthday, targetDate, { exact: true });
    const usedThisYear =
      (await this.appointmentRepository.countBirthdayDiscountsByUserAndYear(userId, targetDate.year)) > 0;

    return {
      eligibleForDate,
      available: eligibleForDate && !usedThisYear,
      discountPercent: DISCOUNT_PERCENT,
      eligibleCategories: ELIGIBLE_CATEGORIES,
      usedThisYear
    };
  }
}
