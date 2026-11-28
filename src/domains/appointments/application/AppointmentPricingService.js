import { ServiceNotFound } from '../../services/domain/ServiceErrors.js';
import { BirthdayDiscountPolicy } from '../domain/BirthdayDiscountPolicy.js';
import { BirthdayDiscountAlreadyUsed } from '../domain/AppointmentErrors.js';
import { Birthday } from '../../auth/domain/Birthday.js';
import { ValidationError } from '../../../shared/domain/DomainError.js';
import { todayInTimezone } from '../../../shared/domain/dateUtils.js';
import env from '../../../config/env.js';

export class AppointmentPricingService {
  /**
   * @param {Object} deps
   * @param {import('../../auth/domain/IUserRepository').IUserRepository} deps.userRepository
   * @param {import('../../services/domain/IServiceRepository').IServiceRepository} deps.serviceRepository
   * @param {import('../domain/IAppointmentRepository').IAppointmentRepository} deps.appointmentRepository
   */
  constructor({ userRepository, serviceRepository, appointmentRepository }) {
    this.userRepository = userRepository;
    this.serviceRepository = serviceRepository;
    this.appointmentRepository = appointmentRepository;
  }

  /**
   * Calcula el precio de una cita teniendo en cuenta el descuento de cumpleaños.
   * @param {{ userId: string, serviceId: string, date?: string, applyBirthdayDiscount?: boolean }} params
   * @returns {Promise<{ service: import('../../services/domain/Service.entity').Service, originalPrice: number, discountPercent: number, discountAmount: number, finalPrice: number, reason: 'birthday' | null, birthdayDiscountYear: number | null }>}
   */
  async quote({ userId, serviceId, date, applyBirthdayDiscount = date === undefined }) {
    const service = await this.serviceRepository.findById(serviceId);
    if (!service) {
      throw new ServiceNotFound();
    }

    let discount = { applies: false, percent: 0, reason: null };
    let birthdayDiscountYear = null;
    if (applyBirthdayDiscount === true) {
      const user = await this.userRepository.findById(userId);
      const birthday = user?.birthday;
      const [year, month, day] = date?.split('-').map(Number) ?? [];
      const targetDate = date ? { year, month, day } : todayInTimezone(env.APP_TIMEZONE);
      if (date && (!birthday || !Birthday.matches(birthday, targetDate, { exact: true }))) {
        throw new ValidationError('El descuento de cumpleaños solo aplica para citas en la fecha de tu cumpleaños');
      }
      const alreadyUsed =
        (await this.appointmentRepository.countBirthdayDiscountsByUserAndYear(userId, targetDate.year)) > 0;
      if (date && alreadyUsed) throw new BirthdayDiscountAlreadyUsed();

      discount = BirthdayDiscountPolicy.evaluate({
        birthday,
        service,
        today: targetDate,
        alreadyUsedThisYear: alreadyUsed,
        exactDate: Boolean(date)
      });
      if (date && !discount.applies) {
        throw new ValidationError('El servicio seleccionado no admite el descuento de cumpleaños');
      }
      if (discount.applies) birthdayDiscountYear = targetDate.year;
    }

    const { discountAmount, finalPrice } = BirthdayDiscountPolicy.compute(service.price, discount.percent);

    return {
      service,
      originalPrice: service.price,
      discountPercent: discount.percent,
      discountAmount,
      finalPrice,
      reason: discount.reason,
      birthdayDiscountYear
    };
  }
}
