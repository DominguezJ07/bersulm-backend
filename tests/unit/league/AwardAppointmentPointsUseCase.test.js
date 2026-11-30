import { jest } from '@jest/globals';
import { AwardAppointmentPointsUseCase } from '../../../src/domains/league/application/AwardAppointmentPointsUseCase.js';

describe('AwardAppointmentPointsUseCase', () => {
  let useCase;
  let mockEntryRepo;
  let mockStandingRepo;
  let mockUserRepo;
  let mockSocketNotifier;
  let mockSeasonRepo;

  beforeEach(() => {
    mockEntryRepo = {
      create: jest.fn()
    };
    mockStandingRepo = {
      increment: jest.fn()
    };
    mockUserRepo = {
      findById: jest.fn().mockResolvedValue({ _id: 'u1', role: 'client', isActive: true })
    };
    mockSocketNotifier = jest.fn();
    mockSeasonRepo = { findBySeason: jest.fn().mockResolvedValue(null) };

    useCase = new AwardAppointmentPointsUseCase(
      mockEntryRepo,
      mockStandingRepo,
      mockUserRepo,
      mockSocketNotifier,
      mockSeasonRepo
    );
  });

  const baseAppointment = () => ({
    _id: 'appt_123',
    userId: 'u1',
    serviceId: 'svc_1',
    serviceName: 'Corte Degradado',
    date: '2026-11-10',
    time: '14:00',
    status: 'completed'
  });

  it('omite los puntos con la temporada cerrada y los suma para otra cita al reabrir', async () => {
    const appointment = baseAppointment();
    mockSeasonRepo.findBySeason.mockResolvedValue({ status: 'closed' });
    await expect(useCase.execute({ appointment, serviceLeaguePoints: 15 })).resolves.toEqual({
      awarded: 0,
      seasonClosed: true
    });
    expect(mockEntryRepo.create).not.toHaveBeenCalled();
    expect(mockStandingRepo.increment).not.toHaveBeenCalled();

    mockSeasonRepo.findBySeason.mockResolvedValue({ status: 'open' });
    mockEntryRepo.create.mockResolvedValue({ _id: 'entry_after_reopen' });
    mockStandingRepo.increment.mockResolvedValue({ points: 15 });
    await expect(
      useCase.execute({ appointment: { ...appointment, _id: 'appt_after_reopen' }, serviceLeaguePoints: 15 })
    ).resolves.toEqual({ awarded: 15 });
    expect(mockSeasonRepo.findBySeason).toHaveBeenLastCalledWith('2026-11');
    expect(mockStandingRepo.increment).toHaveBeenCalledTimes(1);
  });

  it('completar cita con servicio de 15 pts → +15 y entry creado', async () => {
    const appointment = baseAppointment();
    mockEntryRepo.create.mockResolvedValueOnce({
      _id: 'entry_1',
      userId: 'u1',
      season: '2026-11',
      points: 15,
      source: 'appointment',
      appointmentId: 'appt_123'
    });
    mockStandingRepo.increment.mockResolvedValueOnce({
      season: '2026-11',
      userId: 'u1',
      points: 15
    });

    const result = await useCase.execute({
      appointment,
      serviceLeaguePoints: 15
    });

    expect(result).toEqual({ awarded: 15 });
    expect(mockEntryRepo.create).toHaveBeenCalledTimes(1);
    expect(mockEntryRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        season: '2026-11',
        points: 15,
        source: 'appointment',
        appointmentId: 'appt_123'
      })
    );
    expect(mockStandingRepo.increment).toHaveBeenCalledTimes(1);
    expect(mockStandingRepo.increment).toHaveBeenCalledWith('2026-11', 'u1', 15, expect.any(Date));
    expect(mockSocketNotifier).toHaveBeenCalledWith('u1', { season: '2026-11', points: 15 });
  });

  it('completar dos veces/concurrente → solo +15 (idempotente por índice único 11000)', async () => {
    const appointment = baseAppointment();

    // First call: create succeeds
    mockEntryRepo.create.mockResolvedValueOnce({
      _id: 'entry_1',
      points: 15
    });
    mockStandingRepo.increment.mockResolvedValueOnce({ points: 15 });

    const firstResult = await useCase.execute({
      appointment,
      serviceLeaguePoints: 15
    });
    expect(firstResult).toEqual({ awarded: 15 });
    expect(mockStandingRepo.increment).toHaveBeenCalledTimes(1);

    // Second call: create returns null (simulating duplicate key 11000 caught in repo)
    mockEntryRepo.create.mockResolvedValueOnce(null);

    const secondResult = await useCase.execute({
      appointment,
      serviceLeaguePoints: 15
    });

    expect(secondResult).toEqual({ awarded: 0 });
    // Standing is NOT incremented again
    expect(mockStandingRepo.increment).toHaveBeenCalledTimes(1);
  });

  it('servicio con 0 → sin entry ni incremento', async () => {
    const appointment = baseAppointment();

    const result = await useCase.execute({
      appointment,
      serviceLeaguePoints: 0
    });

    expect(result).toEqual({ awarded: 0 });
    expect(mockEntryRepo.create).not.toHaveBeenCalled();
    expect(mockStandingRepo.increment).not.toHaveBeenCalled();
  });

  it('usuario inactivo o admin → no recibe puntos', async () => {
    mockUserRepo.findById.mockResolvedValueOnce({
      _id: 'admin_1',
      role: 'admin',
      isActive: true
    });

    const appointment = { ...baseAppointment(), userId: 'admin_1' };

    const result = await useCase.execute({
      appointment,
      serviceLeaguePoints: 20
    });

    expect(result).toEqual({ awarded: 0 });
    expect(mockEntryRepo.create).not.toHaveBeenCalled();
  });
});
