import { Appointment } from '../domain/Appointment.entity.js';
import { SlotNotAvailable, BirthdayDiscountAlreadyUsed } from '../domain/AppointmentErrors.js';

export class CreateAppointmentUseCase {
  /**
   * @param {import('../domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   * @param {import('../../services/domain/IServiceRepository').IServiceRepository} serviceRepository
   * @param {import('./AppointmentPricingService').AppointmentPricingService} pricingService
   */
  constructor(appointmentRepository, serviceRepository, pricingService) {
    this.appointmentRepository = appointmentRepository;
    this.serviceRepository = serviceRepository;
    this.pricingService = pricingService;
  }

  /**
   * @param {Object} data
   * @param {string} data.userId
   * @param {string} data.serviceId
   * @param {string} data.date
   * @param {string} data.time
   * @param {string} [data.notes]
   */
  async execute({ userId, serviceId, date, time, notes }) {
    // 1. Check availability
    const existing = await this.appointmentRepository.findByDate(date);
    const isBooked = existing.some((a) => a.time === time && a.status !== 'cancelled');
    if (isBooked) throw new SlotNotAvailable();

    const blocked = await this.appointmentRepository.findBlockedSlots(date);
    if (blocked.includes(time)) throw new SlotNotAvailable();

    // 2. Calculate price on the server; never trust client-sent price/discount
    const { originalPrice, discountPercent, discountAmount, finalPrice, reason, birthdayDiscountYear } =
      await this.pricingService.quote({ userId, serviceId });

    // 3. Create appointment
    const appointment = Appointment.create({
      userId,
      serviceId,
      date,
      time,
      notes,
      totalPrice: finalPrice,
      originalPrice,
      discountPercent,
      discountReason: reason,
      birthdayDiscountYear
    });

    try {
      return await this.appointmentRepository.save(appointment);
    } catch (err) {
      if (err instanceof SlotNotAvailable || err instanceof BirthdayDiscountAlreadyUsed) {
        throw err;
      }
      throw err;
    }
  }
}
