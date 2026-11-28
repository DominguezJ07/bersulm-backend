import { jest } from '@jest/globals';
import { resolveActiveTheme } from '../../src/domains/appearance/domain/ThemeResolver.js';
import { DEFAULT_THEME_KEY } from '../../src/domains/appearance/domain/ThemePresets.js';
import { GetActiveThemeUseCase } from '../../src/domains/appearance/application/GetActiveThemeUseCase.js';

it('devuelve el tema global al comenzar y terminar su horario, aunque se haya consultado justo antes', async () => {
  const schedule = {
    themeKey: 'navidad',
    startsAt: new Date('2026-12-01T05:00:00Z'),
    endsAt: new Date('2026-12-26T05:00:00Z')
  };
  const repository = {
    getManual: jest.fn().mockResolvedValue(null),
    findActiveSchedules: jest.fn(async (date) =>
      date >= schedule.startsAt && date < schedule.endsAt ? [schedule] : []
    )
  };
  const useCase = new GetActiveThemeUseCase(repository);

  await expect(useCase.execute(new Date('2026-12-01T04:59:59Z'))).resolves.toMatchObject({ key: DEFAULT_THEME_KEY });
  await expect(useCase.execute(schedule.startsAt)).resolves.toMatchObject({ key: 'navidad', source: 'schedule' });
  await expect(useCase.execute(new Date('2026-12-26T04:59:59Z'))).resolves.toMatchObject({ key: 'navidad' });
  await expect(useCase.execute(schedule.endsAt)).resolves.toMatchObject({ key: DEFAULT_THEME_KEY });
});

describe('ThemeResolver', () => {
  const now = new Date('2026-10-15T12:00:00Z');

  it('debe retornar manual vigente cuando until es futuro', () => {
    const future = new Date('2026-10-20T00:00:00Z');
    const result = resolveActiveTheme({
      manual: { themeKey: 'navidad', until: future },
      schedules: [],
      now
    });

    expect(result).toEqual({
      key: 'navidad',
      source: 'manual',
      validUntil: future
    });
  });

  it('debe retornar manual vigente cuando until es null (indefinido)', () => {
    const result = resolveActiveTheme({
      manual: { themeKey: 'seleccion', until: null },
      schedules: [],
      now
    });

    expect(result).toEqual({
      key: 'seleccion',
      source: 'manual',
      validUntil: null
    });
  });

  it('debe ignorar manual vencido y volver a default o schedule', () => {
    const past = new Date('2026-10-10T00:00:00Z');
    const result = resolveActiveTheme({
      manual: { themeKey: 'navidad', until: past },
      schedules: [],
      now
    });

    expect(result).toEqual({
      key: DEFAULT_THEME_KEY,
      source: 'default',
      validUntil: null
    });
  });

  it('debe retornar schedule activo cuando startsAt <= now < endsAt y manual está vencido o ausente', () => {
    const startsAt = new Date('2026-10-01T00:00:00Z');
    const endsAt = new Date('2026-10-31T23:59:59Z');
    const past = new Date('2026-10-10T00:00:00Z');

    const result = resolveActiveTheme({
      manual: { themeKey: 'dia-padre', until: past },
      schedules: [
        {
          themeKey: 'halloween',
          startsAt,
          endsAt
        }
      ],
      now
    });

    expect(result).toEqual({
      key: 'halloween',
      source: 'schedule',
      validUntil: endsAt
    });
  });

  it('debe retornar default cuando no hay manual ni schedules activos', () => {
    const result = resolveActiveTheme({
      manual: null,
      schedules: [],
      now
    });

    expect(result).toEqual({
      key: DEFAULT_THEME_KEY,
      source: 'default',
      validUntil: null
    });
  });

  it('debe retornar default si el themeKey manual no existe en presets', () => {
    const result = resolveActiveTheme({
      manual: { themeKey: 'tema-fantasma', until: null },
      schedules: [],
      now
    });

    expect(result).toEqual({
      key: DEFAULT_THEME_KEY,
      source: 'default',
      validUntil: null
    });
  });

  it('debe retornar default si el themeKey de schedule no existe en presets', () => {
    const startsAt = new Date('2026-10-01T00:00:00Z');
    const endsAt = new Date('2026-10-31T23:59:59Z');

    const result = resolveActiveTheme({
      manual: null,
      schedules: [
        {
          themeKey: 'tema-inexistente',
          startsAt,
          endsAt
        }
      ],
      now
    });

    expect(result).toEqual({
      key: DEFAULT_THEME_KEY,
      source: 'default',
      validUntil: null
    });
  });

  it('debe priorizar manual activo sobre schedule activo', () => {
    const startsAt = new Date('2026-10-01T00:00:00Z');
    const endsAt = new Date('2026-10-31T23:59:59Z');

    const result = resolveActiveTheme({
      manual: { themeKey: 'navidad', until: null },
      schedules: [
        {
          themeKey: 'halloween',
          startsAt,
          endsAt
        }
      ],
      now
    });

    expect(result).toEqual({
      key: 'navidad',
      source: 'manual',
      validUntil: null
    });
  });
});
