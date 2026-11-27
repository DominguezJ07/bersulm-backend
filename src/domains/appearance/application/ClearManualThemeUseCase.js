export class ClearManualThemeUseCase {
  constructor(appearanceRepository, activeThemeUseCase) {
    this.appearanceRepository = appearanceRepository;
    this.activeThemeUseCase = activeThemeUseCase;
  }

  async execute() {
    const result = await this.appearanceRepository.clearManual();
    if (this.activeThemeUseCase?.invalidate) {
      this.activeThemeUseCase.invalidate();
    }
    return result;
  }
}
