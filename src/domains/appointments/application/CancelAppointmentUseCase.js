import { AppointmentNotFound, CannotCancelPastAppointment, CancelTooLate } from '../domain/AppointmentErrors.js';
import { CANCEL_MIN_MINUTES } from '../domain/BookingRules.js';
import { ConflictError } from '../../../shared/domain/DomainError.js';
import { nowInTimezone } from '../../../shared/domain/timezone.js';
import env from '../../../config/env.js';

export class CancelAppointmentUseCase {
  /**
   * @param {import('../domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   */
  constructor(appointmentRepository) {
    this.appointmentRepository = appointmentRepository;
  }

  /**
   * @param {string} id
   * @param {string} userId
   * @param {string} reason
   */
  async execute(id, userId, reason) {
    const appointment = await this.appointmentRepository.findById(id);
    if (!appointment || appointment.userId !== userId) {
      throw new AppointmentNotFound();
    }

    if (!['pending', 'confirmed'].includes(appointment.status)) {
      throw new CannotCancelPastAppointment();
    }

    const tz = env.APP_TIMEZONE || 'America/Bogota';
    // Las horas almacenadas tienen precisión de minutos.
    const cutoff = new Date(Math.ceil(Date.now() / 60_000 + CANCEL_MIN_MINUTES) * 60_000);
    const { date: cutoffDate, time: cutoffTime } = nowInTimezone(tz, cutoff);
    const cutoffDateTime = `${cutoffDate}T${cutoffTime}`;
    const appointmentDateTime = `${appointment.date}T${appointment.time}`;

    if (appointmentDateTime < cutoffDateTime) {
      throw new CancelTooLate();
    }

    const updated = await this.appointmentRepository.updateStatusIfCurrent(id, appointment.status, 'cancelled', {
      cancelledAt: new Date(),
      cancelReason: reason || 'Cancelada por el cliente'
    });

    if (!updated) {
      throw new ConflictError('La cita ya fue actualizada');
    }

    return updated;
  }
}
