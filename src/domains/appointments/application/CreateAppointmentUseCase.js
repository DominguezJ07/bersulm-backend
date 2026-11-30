import { Appointment } from '../domain/Appointment.entity.js';
import { SlotNotAvailable, ActiveAppointmentsLimitReached } from '../domain/AppointmentErrors.js';
import { MAX_ACTIVE_APPOINTMENTS } from '../domain/BookingRules.js';
import { ValidationError } from '../../../shared/domain/DomainError.js';
import { ServiceNotFound } from '../../services/domain/ServiceErrors.js';
import { generateSlots, getOccupiedSlots, slotsForDuration } from '../../../shared/domain/SlotsHelper.js';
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
    this.pendingBookings = new Map();
  }

  /**
   * @param {Object} data
   * @param {string} data.userId
   * @param {string} data.serviceId
   * @param {string} data.date
   * @param {string} data.time
   * @param {string} [data.notes]
   * @param {string} [data.role]
   * @param {boolean} [data.applyBirthdayDiscount]
   */
  async execute({ userId, serviceId, date, time, notes, role, applyBirthdayDiscount = false }) {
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

    const durationMin = Number.isFinite(service.durationMin) && service.durationMin > 0 ? service.durationMin : 30;
    const booking = { userId, serviceId, date, time, durationMin, notes, applyBirthdayDiscount };
    if (role === 'admin') return this._book(booking);

    // Serializa los intentos del mismo cliente que llegan a esta instancia.
    const previous = this.pendingBookings.get(userId) ?? Promise.resolve();
    const current = previous
      .catch(() => {})
      .then(async () => {
        const active = await this.appointmentRepository.countActiveByUser(userId, nowInTimezone(tz));
        if (active >= MAX_ACTIVE_APPOINTMENTS) throw new ActiveAppointmentsLimitReached();
        return this._book(booking);
      });
    this.pendingBookings.set(userId, current);
    try {
      return await current;
    } finally {
      if (this.pendingBookings.get(userId) === current) this.pendingBookings.delete(userId);
    }
  }

  async _book({ userId, serviceId, date, time, durationMin, notes, applyBirthdayDiscount }) {
    const occupiedSlots = slotsForDuration(time, durationMin);
    const existing = await this.appointmentRepository.findByDate(date);
    const bookedSlots = new Set(
      existing.filter((appointment) => appointment.status !== 'cancelled').flatMap(getOccupiedSlots)
    );

    const blocked = await this.appointmentRepository.findBlockedSlots(date);
    if (occupiedSlots.some((slot) => bookedSlots.has(slot) || blocked.includes(slot))) throw new SlotNotAvailable();

    // 5. Calculate price on the server; never trust client-sent price/discount
    const { originalPrice, discountPercent, finalPrice, reason, birthdayDiscountYear } =
      await this.pricingService.quote({ userId, serviceId, date, applyBirthdayDiscount });

    // 6. Create appointment
    const appointment = Appointment.create({
      userId,
      serviceId,
      date,
      time,
      durationMin,
      occupiedSlots,
      notes,
      totalPrice: finalPrice,
      originalPrice,
      discountPercent,
      discountReason: reason,
      birthdayDiscountYear
    });

    return this.appointmentRepository.save(appointment);
  }
}
