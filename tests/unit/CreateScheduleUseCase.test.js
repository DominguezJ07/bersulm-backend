import { jest } from '@jest/globals';
import { CreateScheduleUseCase } from '../../src/domains/appearance/application/CreateScheduleUseCase.js';
import { ThemeNotFound, InvalidSchedule, ScheduleOverlap } from '../../src/domains/appearance/domain/ThemeErrors.js';

describe('CreateScheduleUseCase', () => {
  let useCase;
  let mockRepo;
  let mockActiveThemeUseCase;

  beforeEach(() => {
    mockRepo = {
      findOverlapping: jest.fn(),
      createSchedule: jest.fn()
    };
    mockActiveThemeUseCase = {
      invalidate: jest.fn()
    };
    useCase = new CreateScheduleUseCase(mockRepo, mockActiveThemeUseCase);
  });

  it('debe lanzar ThemeNotFound si el preset no existe', async () => {
    await expect(
      useCase.execute({
        themeKey: 'no-existe',
        label: 'Invalido',
        startDate: '2026-11-01',
        endDate: '2026-11-15',
        userId: 'admin123'
      })
    ).rejects.toThrow(ThemeNotFound);
  });

  it('debe lanzar InvalidSchedule si endDate < startDate', async () => {
    await expect(
      useCase.execute({
        themeKey: 'navidad',
        startDate: '2026-12-15',
        endDate: '2026-12-01',
        userId: 'admin123'
      })
    ).rejects.toThrow(InvalidSchedule);
  });

  it('debe lanzar InvalidSchedule si faltan fechas o son inválidas', async () => {
    await expect(
      useCase.execute({
        themeKey: 'navidad',
        startDate: '',
        endDate: '2026-12-15',
        userId: 'admin123'
      })
    ).rejects.toThrow(InvalidSchedule);
  });

  it('debe lanzar InvalidSchedule si la duración supera los 62 días', async () => {
    await expect(
      useCase.execute({
        themeKey: 'navidad',
        startDate: '2026-06-01',
        endDate: '2026-09-01',
        userId: 'admin123'
      })
    ).rejects.toThrow(InvalidSchedule);
  });

  it('debe lanzar InvalidSchedule si la programación termina en el pasado', async () => {
    await expect(
      useCase.execute({
        themeKey: 'navidad',
        startDate: '2020-01-01',
        endDate: '2020-01-10',
        userId: 'admin123'
      })
    ).rejects.toThrow(InvalidSchedule);
  });

  it('debe lanzar ScheduleOverlap si ya hay un schedule en esas fechas', async () => {
    mockRepo.findOverlapping.mockResolvedValue([
      { _id: 'sched1', themeKey: 'halloween', startsAt: new Date(), endsAt: new Date() }
    ]);

    await expect(
      useCase.execute({
        themeKey: 'navidad',
        startDate: '2026-12-01',
        endDate: '2026-12-25',
        userId: 'admin123'
      })
    ).rejects.toThrow(ScheduleOverlap);

    expect(mockRepo.findOverlapping).toHaveBeenCalledTimes(1);
    expect(mockRepo.createSchedule).not.toHaveBeenCalled();
    expect(mockActiveThemeUseCase.invalidate).not.toHaveBeenCalled();
  });

  it('debe crear el schedule e invalidar la caché si los datos son válidos', async () => {
    mockRepo.findOverlapping.mockResolvedValue([]);
    const createdDoc = {
      _id: 'new123',
      themeKey: 'navidad',
      label: 'Navidad 2026',
      startsAt: new Date('2026-12-01T00:00:00-05:00'),
      endsAt: new Date('2026-12-25T23:59:59.999-05:00'),
      createdBy: 'admin123'
    };
    mockRepo.createSchedule.mockResolvedValue(createdDoc);

    const result = await useCase.execute({
      themeKey: 'navidad',
      label: 'Navidad 2026',
      startDate: '2026-12-01',
      endDate: '2026-12-25',
      userId: 'admin123'
    });

    expect(result).toEqual(createdDoc);
    expect(mockRepo.createSchedule).toHaveBeenCalledTimes(1);
    expect(mockActiveThemeUseCase.invalidate).toHaveBeenCalledTimes(1);
  });
});
