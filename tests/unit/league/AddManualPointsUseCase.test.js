import { jest } from '@jest/globals';
import { AddManualPointsUseCase } from '../../../src/domains/league/application/AddManualPointsUseCase.js';
import {
  LeagueValidationError,
  LeagueUserNotEligible,
  InsufficientLeaguePoints
} from '../../../src/domains/league/domain/LeagueErrors.js';

describe('AddManualPointsUseCase', () => {
  let useCase;
  let mockEntryRepo;
  let mockStandingRepo;
  let mockUserRepo;
  let mockSocketNotifier;

  beforeEach(() => {
    mockEntryRepo = {
      create: jest.fn().mockImplementation((e) => Promise.resolve({ _id: 'entry_m1', ...e }))
    };
    mockStandingRepo = {
      getPoints: jest.fn().mockResolvedValue(100),
      increment: jest.fn().mockImplementation((season, userId, pts) => Promise.resolve({ points: 100 + pts }))
    };
    mockUserRepo = {
      findById: jest.fn().mockResolvedValue({ _id: 'u1', role: 'client', isActive: true })
    };
    mockSocketNotifier = jest.fn();

    useCase = new AddManualPointsUseCase(mockEntryRepo, mockStandingRepo, mockUserRepo, mockSocketNotifier);
  });

  it('adds manual positive points successfully', async () => {
    const result = await useCase.execute({
      userId: 'u1',
      points: 50,
      source: 'manual',
      reason: 'Ganador de dinámica en Instagram',
      adminId: 'admin_1'
    });

    expect(result.currentPoints).toBe(150);
    expect(mockEntryRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        points: 50,
        source: 'manual',
        reason: 'Ganador de dinámica en Instagram'
      })
    );
    expect(mockSocketNotifier).toHaveBeenCalled();
  });

  it('rechaza el ajuste manual con la temporada cerrada', async () => {
    useCase.leagueSeasonRepository = { findBySeason: jest.fn().mockResolvedValue({ status: 'closed' }) };

    await expect(useCase.execute({ userId: 'u1', points: 50, reason: 'Ajuste manual' })).rejects.toMatchObject({
      statusCode: 409,
      message: 'La temporada está cerrada'
    });
    expect(mockEntryRepo.create).not.toHaveBeenCalled();
    expect(mockStandingRepo.increment).not.toHaveBeenCalled();
  });

  it('resta que deja negativo → 400 "El cliente solo tiene X puntos este mes"', async () => {
    mockStandingRepo.getPoints.mockResolvedValue(30);

    // Trying to subtract 50 when user only has 30
    await expect(
      useCase.execute({
        userId: 'u1',
        points: -50,
        source: 'manual',
        reason: 'Corrección de puntos erróneos',
        adminId: 'admin_1'
      })
    ).rejects.toThrow(InsufficientLeaguePoints);

    await expect(
      useCase.execute({
        userId: 'u1',
        points: -50,
        source: 'manual',
        reason: 'Corrección de puntos erróneos',
        adminId: 'admin_1'
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'El cliente solo tiene 30 puntos este mes'
    });

    expect(mockEntryRepo.create).not.toHaveBeenCalled();
  });

  it('rejects manual points without reason or reason < 3 chars with 400', async () => {
    await expect(
      useCase.execute({
        userId: 'u1',
        points: 20,
        source: 'manual',
        reason: ''
      })
    ).rejects.toThrow(LeagueValidationError);

    await expect(
      useCase.execute({
        userId: 'u1',
        points: 20,
        source: 'manual',
        reason: 'ab'
      })
    ).rejects.toThrow(LeagueValidationError);
  });

  it('rejects points out of range (> 500, < -500, or 0)', async () => {
    await expect(
      useCase.execute({
        userId: 'u1',
        points: 0,
        source: 'manual',
        reason: 'Válido motivo'
      })
    ).rejects.toThrow(LeagueValidationError);

    await expect(
      useCase.execute({
        userId: 'u1',
        points: 501,
        source: 'manual',
        reason: 'Válido motivo'
      })
    ).rejects.toThrow(LeagueValidationError);
  });

  it('admin o usuario inactivo no es elegible → 400 LeagueUserNotEligible', async () => {
    mockUserRepo.findById.mockResolvedValue({
      _id: 'admin_1',
      role: 'admin',
      isActive: true
    });

    await expect(
      useCase.execute({
        userId: 'admin_1',
        points: 25,
        source: 'manual',
        reason: 'Motivo de prueba'
      })
    ).rejects.toThrow(LeagueUserNotEligible);
  });
});
