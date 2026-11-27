export class ListSchedulesUseCase {
  constructor(appearanceRepository) {
    this.appearanceRepository = appearanceRepository;
  }

  async execute() {
    const fromDate = new Date();
    return this.appearanceRepository.listSchedules({ fromDate });
  }
}
