import { ServiceNotFound } from '../../services/domain/ServiceErrors.js';
import { BirthdayDiscountPolicy } from '../domain/BirthdayDiscountPolicy.js';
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
   * NOTA: el descuento se evalúa con la fecha/hora actual del servidor en APP_TIMEZONE.
   * Si el usuario consulta un quote y crea la cita en días distintos, el precio final
   * lo decide el servidor al momento de crear, no el quote previo.
   *
   * @param {{ userId: string, serviceId: string }} params
   * @returns {Promise<{ service: import('../../services/domain/Service.entity').Service, originalPrice: number, discountPercent: number, discountAmount: number, finalPrice: number, reason: 'birthday' | null, birthdayDiscountYear: number | null }>}
   */
  async quote({ userId, serviceId }) {
    const service = await this.serviceRepository.findById(serviceId);
    if (!service) {
      throw new ServiceNotFound();
    }

    const user = await this.userRepository.findById(userId);
    const birthday = user?.birthday || null;

    const today = todayInTimezone(env.APP_TIMEZONE);
    const alreadyUsed = (await this.appointmentRepository.countBirthdayDiscountsByUserAndYear(userId, today.year)) > 0;

    const { applies, percent, reason } = BirthdayDiscountPolicy.evaluate({
      birthday,
      service,
      today,
      alreadyUsedThisYear: alreadyUsed
    });

    const { discountAmount, finalPrice } = BirthdayDiscountPolicy.compute(service.price, percent);

    return {
      service,
      originalPrice: service.price,
      discountPercent: percent,
      discountAmount,
      finalPrice,
      reason,
      birthdayDiscountYear: applies ? today.year : null
    };
  }
}
