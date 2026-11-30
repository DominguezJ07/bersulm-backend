import { generateSlots, getOccupiedSlots } from '../../../shared/domain/SlotsHelper.js';
import { nowInTimezone } from '../../../shared/domain/timezone.js';
import { ValidationError } from '../../../shared/domain/DomainError.js';
import env from '../../../config/env.js';

export class GetAvailableSlotsUseCase {
  /**
   * @param {import('../domain/IAppointmentRepository').IAppointmentRepository} appointmentRepository
   */
  constructor(appointmentRepository) {
    this.appointmentRepository = appointmentRepository;
  }

  /**
   * @param {string} date - YYYY-MM-DD
   * @returns {Promise<string[]>}
   */
  async execute(date) {
    if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ValidationError('Fecha inválida');
    }

    const [y, m, d] = date.split('-').map(Number);
    const parsedDate = new Date(y, m - 1, d);
    if (parsedDate.getFullYear() !== y || parsedDate.getMonth() !== m - 1 || parsedDate.getDate() !== d) {
      throw new ValidationError('Fecha inválida');
    }

    const tz = env.APP_TIMEZONE || 'America/Bogota';
    const { date: todayDate, time: nowTime } = nowInTimezone(tz);

    const allSlots = generateSlots();

    const appointments = await this.appointmentRepository.findByDate(date);
    const bookedSlots = new Set(appointments.filter((a) => a.status !== 'cancelled').flatMap(getOccupiedSlots));
    const blockedSlots = await this.appointmentRepository.findBlockedSlots(date);

    let available = allSlots.filter((slot) => !bookedSlots.has(slot) && !blockedSlots.includes(slot));

    if (date === todayDate) {
      const [nowH, nowM] = nowTime.split(':').map(Number);
      const minAllowedMinutes = nowH * 60 + nowM + 15;
      available = available.filter((slot) => {
        const [slotH, slotM] = slot.split(':').map(Number);
        return slotH * 60 + slotM > minAllowedMinutes;
      });
    }

    return available;
  }
}
