import { Birthday } from '../../auth/domain/Birthday.js';

export const DISCOUNT_PERCENT = 20;
export const ELIGIBLE_CATEGORIES = ['corte'];

export class BirthdayDiscountPolicy {
  /**
   * @param {Object} params
   * @param {{ month: number, day: number } | null} params.birthday
   * @param {import('../../services/domain/Service.entity').Service} params.service
   * @param {{ year: number, month: number, day: number }} params.today
   * @param {boolean} params.alreadyUsedThisYear
   * @param {boolean} [params.exactDate]
   * @returns {{ applies: boolean, percent: number, reason: 'birthday' | null }}
   */
  static evaluate({ birthday, service, today, alreadyUsedThisYear, exactDate }) {
    const applies =
      !!birthday &&
      ELIGIBLE_CATEGORIES.includes(service.category) &&
      Birthday.matches(birthday, today, { exact: exactDate }) &&
      !alreadyUsedThisYear;

    return {
      applies,
      percent: applies ? DISCOUNT_PERCENT : 0,
      reason: applies ? 'birthday' : null
    };
  }

  /**
   * @param {number} originalPrice
   * @param {number} percent
   * @returns {{ discountAmount: number, finalPrice: number }}
   */
  static compute(originalPrice, percent) {
    const discountAmount = Math.round((originalPrice * percent * 100) / 100) / 100;
    const finalPrice = Math.round((originalPrice - discountAmount) * 100) / 100;
    return { discountAmount, finalPrice };
  }
}
