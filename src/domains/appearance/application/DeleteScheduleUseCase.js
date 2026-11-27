import { ScheduleNotFound } from '../domain/ThemeErrors.js';

export class DeleteScheduleUseCase {
  constructor(appearanceRepository, activeThemeUseCase) {
    this.appearanceRepository = appearanceRepository;
    this.activeThemeUseCase = activeThemeUseCase;
  }

  async execute(id) {
    const deleted = await this.appearanceRepository.deleteSchedule(id);
    if (!deleted) {
      throw new ScheduleNotFound();
    }

    if (this.activeThemeUseCase?.invalidate) {
      this.activeThemeUseCase.invalidate();
    }

    return true;
  }
}
