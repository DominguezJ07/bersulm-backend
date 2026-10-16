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
   * @param {{ userId: string }} params
   * @returns {Promise<{ isBirthday: boolean, available: boolean, discountPercent: number, eligibleCategories: string[], today: string }>}
   */
  async execute({ userId }) {
    const user = await this.userRepository.findById(userId);
    const birthday = user?.birthday || null;

    const today = todayInTimezone(env.APP_TIMEZONE);
    const isBirthday = !!birthday && Birthday.matches(birthday, today);

    const usedCount = isBirthday
      ? await this.appointmentRepository.countBirthdayDiscountsByUserAndYear(userId, today.year)
      : 0;
    const available = isBirthday && usedCount === 0;

    return {
      isBirthday,
      available,
      discountPercent: DISCOUNT_PERCENT,
      eligibleCategories: ELIGIBLE_CATEGORIES,
      today: today.iso
    };
  }
}
