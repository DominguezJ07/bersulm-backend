import { findPreset } from '../domain/ThemePresets.js';
import { ThemeNotFound, InvalidSchedule, ScheduleOverlap } from '../domain/ThemeErrors.js';

export class CreateScheduleUseCase {
  constructor(appearanceRepository, activeThemeUseCase) {
    this.appearanceRepository = appearanceRepository;
    this.activeThemeUseCase = activeThemeUseCase;
  }

  async execute({ themeKey, label = '', startDate, endDate, userId = null }) {
    if (!startDate || !endDate) {
      throw new InvalidSchedule('Las fechas de inicio y fin son obligatorias');
    }

    const preset = findPreset(themeKey);
    if (!preset) {
      throw new ThemeNotFound();
    }

    if (endDate < startDate) {
      throw new InvalidSchedule('La fecha final debe ser mayor o igual a la fecha inicial');
    }

    const OFFSET = process.env.APP_TZ_OFFSET || '-05:00';
    const startsAt = new Date(`${startDate}T00:00:00${OFFSET}`);
    const endsAt = new Date(`${endDate}T23:59:59.999${OFFSET}`);

    if (isNaN(startsAt.getTime()) || isNaN(endsAt.getTime())) {
      throw new InvalidSchedule('Formato de fecha inválido. Se espera YYYY-MM-DD');
    }

    const durationDays = (endsAt.getTime() - startsAt.getTime()) / (1000 * 60 * 60 * 24);
    if (durationDays > 62) {
      throw new InvalidSchedule('La duración máxima permitida es de 62 días');
    }

    if (endsAt.getTime() <= Date.now()) {
      throw new InvalidSchedule('La programación no puede terminar en el pasado');
    }

    const overlapping = await this.appearanceRepository.findOverlapping(startsAt, endsAt);
    if (overlapping && overlapping.length > 0) {
      throw new ScheduleOverlap();
    }

    const schedule = await this.appearanceRepository.createSchedule({
      themeKey,
      label,
      startsAt,
      endsAt,
      userId
    });

    if (this.activeThemeUseCase?.invalidate) {
      this.activeThemeUseCase.invalidate();
    }

    return schedule;
  }
}
