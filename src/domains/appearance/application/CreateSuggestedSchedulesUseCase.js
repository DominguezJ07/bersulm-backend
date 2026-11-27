export class CreateSuggestedSchedulesUseCase {
  constructor(appearanceRepository, activeThemeUseCase) {
    this.appearanceRepository = appearanceRepository;
    this.activeThemeUseCase = activeThemeUseCase;
  }

  async execute({ year, userId = null }) {
    const targetYear = Number(year);
    const OFFSET = process.env.APP_TZ_OFFSET || '-05:00';

    const suggestions = [
      {
        themeKey: 'dia-padre',
        label: 'Día del Padre',
        startDate: `${targetYear}-06-01`,
        endDate: `${targetYear}-06-30`
      },
      {
        themeKey: 'amor-amistad',
        label: 'Amor y Amistad',
        startDate: `${targetYear}-09-01`,
        endDate: `${targetYear}-09-30`
      },
      {
        themeKey: 'halloween',
        label: 'Halloween',
        startDate: `${targetYear}-10-01`,
        endDate: `${targetYear}-10-31`
      },
      {
        themeKey: 'navidad',
        label: 'Navidad',
        startDate: `${targetYear}-12-01`,
        endDate: `${targetYear}-12-30`
      },
      {
        themeKey: 'ano-nuevo',
        label: 'Año Nuevo',
        startDate: `${targetYear}-12-31`,
        endDate: `${targetYear + 1}-01-06`
      }
    ];

    let created = 0;
    let skipped = 0;
    const nowTime = Date.now();

    for (const item of suggestions) {
      const startsAt = new Date(`${item.startDate}T00:00:00${OFFSET}`);
      const endsAt = new Date(`${item.endDate}T23:59:59.999${OFFSET}`);

      // Salta si ya terminó
      if (endsAt.getTime() <= nowTime) {
        skipped++;
        continue;
      }

      // Salta si se solapa con alguna existente
      const overlapping = await this.appearanceRepository.findOverlapping(startsAt, endsAt);
      if (overlapping && overlapping.length > 0) {
        skipped++;
        continue;
      }

      await this.appearanceRepository.createSchedule({
        themeKey: item.themeKey,
        label: item.label,
        startsAt,
        endsAt,
        userId
      });
      created++;
    }

    if (created > 0 && this.activeThemeUseCase?.invalidate) {
      this.activeThemeUseCase.invalidate();
    }

    return { created, skipped };
  }
}
