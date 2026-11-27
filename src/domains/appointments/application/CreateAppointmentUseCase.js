import { Appointment } from '../domain/Appointment.entity.js';
import { SlotNotAvailable, BirthdayDiscountAlreadyUsed } from '../domain/AppointmentErrors.js';
import { ValidationError } from '../../../shared/domain/DomainError.js';
import { ServiceNotFound } from '../../services/domain/ServiceErrors.js';
import { generateSlots } from '../../../shared/domain/SlotsHelper.js';
import { nowInTimezone } from '../../../shared/domain/timezone.js';
import env from '../../../config/env.js';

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
    // 1. Verify service exists and is active
    const service = await this.serviceRepository.findById(serviceId);
    if (!service) {
      throw new ServiceNotFound();
    }
    if (service.isActive === false) {
      throw new ValidationError('El servicio no está activo');
    }

    // 2. Validate slot time is valid
    const validSlots = generateSlots();
    if (!validSlots.includes(time)) {
      throw new ValidationError('Horario no válido');
    }

    // 3. Timezone validation (past time & max 60 days ahead)
    const tz = env.APP_TIMEZONE || 'America/Bogota';
    const { date: todayDate, time: nowTime } = nowInTimezone(tz);

    if (date < todayDate) {
      throw new ValidationError('No puedes reservar en un horario pasado');
    }

    if (date === todayDate) {
      const [nowH, nowM] = nowTime.split(':').map(Number);
      const [slotH, slotM] = time.split(':').map(Number);
      if (slotH * 60 + slotM <= nowH * 60 + nowM + 15) {
        throw new ValidationError('No puedes reservar en un horario pasado');
      }
    }

    const [y, m, d] = date.split('-').map(Number);
    const [ty, tm, td] = todayDate.split('-').map(Number);
    const diffDays = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / (1000 * 60 * 60 * 24));
    if (diffDays > 60) {
      throw new ValidationError('No puedes reservar con más de 60 días de anticipación');
    }

    // 4. Check availability
    const existing = await this.appointmentRepository.findByDate(date);
    const isBooked = existing.some((a) => a.time === time && a.status !== 'cancelled');
    if (isBooked) throw new SlotNotAvailable();

    const blocked = await this.appointmentRepository.findBlockedSlots(date);
    if (blocked.includes(time)) throw new SlotNotAvailable();

    // 5. Calculate price on the server; never trust client-sent price/discount
    const { originalPrice, discountPercent, finalPrice, reason, birthdayDiscountYear } =
      await this.pricingService.quote({ userId, serviceId });

    // 6. Create appointment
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
