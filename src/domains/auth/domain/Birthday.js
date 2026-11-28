import { ValidationError } from '../../../shared/domain/DomainError.js';
import { daysInMonth, isLeapYear } from '../../../shared/domain/dateUtils.js';

export class Birthday {
  /**
   * @param {{ month: number, day: number }} input
   * @returns {{ month: number, day: number }}
   */
  static create({ month, day }) {
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new ValidationError('El mes del cumpleaños debe ser un entero entre 1 y 12');
    }

    const maxDay = daysInMonth(month, 2024);
    if (!Number.isInteger(day) || day < 1 || day > maxDay) {
      throw new ValidationError(`El día del cumpleaños debe ser un entero entre 1 y ${maxDay}`);
    }

    return { month, day };
  }

  /**
   * @param {{ month: number, day: number }} birthday
   * @param {{ year: number, month: number, day: number }} today
   * @param {{ exact?: boolean }} [options]
   * @returns {boolean}
   */
  static matches(birthday, { year, month, day }, { exact = false } = {}) {
    if (!exact && birthday.month === 2 && birthday.day === 29) {
      if (isLeapYear(year)) {
        return month === 2 && day === 29;
      }
      return month === 2 && day === 28;
    }
    return birthday.month === month && birthday.day === day;
  }
}
