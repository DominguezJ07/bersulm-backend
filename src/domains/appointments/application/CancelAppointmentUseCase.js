import { AppointmentNotFound, CannotCancelPastAppointment } from '../domain/AppointmentErrors.js';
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

    if (appointment.status === 'cancelled' || appointment.status === 'completed') {
      throw new CannotCancelPastAppointment();
    }

    // Compare string against string in APP_TIMEZONE, NO new Date(...)
    const tz = env.APP_TIMEZONE || 'America/Bogota';
    const { date: nowDate, time: nowTime } = nowInTimezone(tz);
    const currentDateTime = `${nowDate}T${nowTime}`;
    const appointmentDateTime = `${appointment.date}T${appointment.time}`;

    if (appointmentDateTime < currentDateTime) {
      throw new CannotCancelPastAppointment();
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
