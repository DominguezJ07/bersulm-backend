import { findPreset } from '../domain/ThemePresets.js';
import { ThemeNotFound, InvalidSchedule } from '../domain/ThemeErrors.js';

export class SetManualThemeUseCase {
  constructor(appearanceRepository, activeThemeUseCase) {
    this.appearanceRepository = appearanceRepository;
    this.activeThemeUseCase = activeThemeUseCase;
  }

  async execute({ themeKey, until = null, userId = null }) {
    const preset = findPreset(themeKey);
    if (!preset) {
      throw new ThemeNotFound();
    }

    let untilDate = null;
    if (until !== null && until !== undefined) {
      untilDate = until instanceof Date ? until : new Date(until);
      if (isNaN(untilDate.getTime()) || untilDate.getTime() <= Date.now()) {
        throw new InvalidSchedule('La fecha debe ser futura');
      }
    }

    const result = await this.appearanceRepository.setManual({
      themeKey,
      until: untilDate,
      userId
    });

    if (this.activeThemeUseCase?.invalidate) {
      this.activeThemeUseCase.invalidate();
    }

    return result;
  }
}
